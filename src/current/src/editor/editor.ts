import {
  type AnySchema,
  object,
  openRoot,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredValueOf,
  type TaggedObjectDefinition,
  type BlockDefinition,
  type StoredBlock,
  type StoredTaggedObject,
  number,
} from "@editor/schema"
import { FlatDocumentStore, type DocumentStore, type NodeRefs } from "@editor/store"

export enum EditorMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}

const emptySection = record(taggedObject({ type: "empty", fields: {} }))
type EmptySection = typeof emptySection
type GeneralSection = ReturnType<typeof record<TaggedObjectDefinition<string, {}>>>

export type WorksheetItem = StoredBlock<string, {}> & {
  definition: BlockDefinition & {
    grade?: unknown
    evaluate?: (
      unit: StoredBlock<string, {}>,
      answer: StoredTaggedObject,
    ) => { hasAnswer: boolean; grade: () => unknown } | undefined
    answer?: { defaultValue(): { type: string } }
  }
}

type GradableItem = WorksheetItem & {
  definition: WorksheetItem["definition"] & {
    answer: NonNullable<WorksheetItem["definition"]["answer"]>
    evaluate: NonNullable<WorksheetItem["definition"]["evaluate"]>
  }
}

function isGradableItem(item: WorksheetItem): item is GradableItem {
  return (
    typeof item.definition.grade === "function" &&
    typeof item.definition.evaluate === "function" &&
    item.definition.answer !== undefined
  )
}

export type WorksheetConfig<Content> = {
  items(content: Content): readonly WorksheetItem[]
  maxAttempts(content: Content): number | "unlimited" | undefined
}

/** A standalone exercise participates in the same worksheet-level checking protocol. */
export function standaloneExercise<Content extends WorksheetItem>(
  maxAttempts: number | "unlimited" | undefined,
): WorksheetConfig<Content> {
  return { items: (content) => [content], maxAttempts: () => maxAttempts }
}

type InitialSnapshot<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  content: SnapshotOf<Content>
  answers: SnapshotOf<Answers>
  feedbacks: SnapshotOf<Feedbacks>
  evaluations?: SnapshotOf<Feedbacks>
  attemptsUsed?: number
}

type SectionOptions<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  initialContent?: never
  answersSchema: Answers
  feedbacksSchema: Feedbacks
  initialSnapshot: InitialSnapshot<Content, Answers, Feedbacks>
}

export type EditorOptions<
  ContentSchema extends AnySchema,
  Refs extends NodeRefs = NodeRefs,
  AnswersSchema extends AnySchema = AnySchema,
  FeedbacksSchema extends AnySchema = AnySchema,
> = {
  schema: ContentSchema
  mode?: EditorMode
  worksheet?: WorksheetConfig<StoredValueOf<ContentSchema>>
  /** External stores remain owned by caller. */
  store?: DocumentStore<Refs>
} & ([EmptySection, EmptySection] extends [AnswersSchema, FeedbacksSchema]
  ?
      | {
          initialContent?: SnapshotOf<ContentSchema>
          answersSchema?: never
          feedbacksSchema?: never
          initialSnapshot?: never
        }
      | SectionOptions<ContentSchema, AnswersSchema, FeedbacksSchema>
  : SectionOptions<ContentSchema, AnswersSchema, FeedbacksSchema>)

function validateEvaluation<Schema extends AnySchema>(
  schema: Schema,
  id: string,
  result: unknown,
): void {
  const temporary = new FlatDocumentStore()
  try {
    // Parse every grading result before writing to learner data.
    const ref = schema.create(temporary, { [id]: result } as SnapshotOf<Schema>)
    schema.bind(temporary, ref).snapshot()
  } finally {
    temporary.dispose()
  }
}

/** Owns its default flat store; caller owns any supplied store. */
export class Editor<
  ContentSchema extends AnySchema = BlockDefinition,
  Refs extends NodeRefs = NodeRefs,
  AnswersSchema extends AnySchema = GeneralSection,
  FeedbacksSchema extends AnySchema = GeneralSection,
> {
  readonly content: StoredValueOf<ContentSchema>
  readonly answers: StoredValueOf<AnswersSchema>
  readonly feedbacks: StoredValueOf<FeedbacksSchema>
  readonly evaluations: StoredValueOf<FeedbacksSchema>
  readonly worksheet: WorksheetConfig<StoredValueOf<ContentSchema>> | undefined
  private readonly ownedStore: FlatDocumentStore | undefined
  private readonly feedbackSchema: FeedbacksSchema | EmptySection
  private readonly transact: (callback: () => void) => void
  private readonly attempts: ReturnType<ReturnType<typeof number>["bind"]>
  private currentMode: EditorMode
  private operation = false
  private revision = 0
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void

  constructor(options: EditorOptions<ContentSchema, Refs, AnswersSchema, FeedbacksSchema>) {
    const { schema, mode = EditorMode.EditingContent } = options
    this.currentMode = mode
    this.worksheet = options.worksheet
    this.feedbackSchema = options.feedbacksSchema ?? emptySection

    const open = <StoreRefs extends NodeRefs>(store: DocumentStore<StoreRefs>) => {
      const rawAnswersSchema = options.answersSchema ?? emptySection
      const answersSchema =
        "withWriteGuard" in rawAnswersSchema &&
        typeof rawAnswersSchema.withWriteGuard === "function"
          ? rawAnswersSchema.withWriteGuard(
              (key: string) =>
                this.operation ||
                (this.currentMode === EditorMode.Answering &&
                  (!this.checked || !this.items.some((item) => item.id === key))),
            )
          : rawAnswersSchema
      const feedbacksSchema = this.feedbackSchema
      const initialSnapshot = options.initialSnapshot ?? {
        content: options.initialContent ?? schema.defaultValue(),
        answers: {},
        feedbacks: {},
      }
      const gated = <S extends AnySchema>(section: S, canWrite: () => boolean): S => ({
        ...section,
        bind: (source, ref) =>
          section.bind(
            {
              ...source,
              transact(callback) {
                if (!canWrite()) throw new Error("Write not permitted in this mode.")
                return source.transact(callback)
              },
            },
            ref,
          ),
      })
      const root = openRoot(
        store,
        object({
          content: gated(schema, () => this.currentMode === EditorMode.EditingContent),
          answers: gated(
            answersSchema,
            () => this.operation || this.currentMode === EditorMode.Answering,
          ),
          feedbacks: gated(feedbacksSchema, () => this.currentMode === EditorMode.GivingFeedback),
          evaluations: gated(feedbacksSchema, () => this.operation),
          attempts: gated(number(), () => this.operation),
        }),
        {
          ...initialSnapshot,
          evaluations: options.initialSnapshot?.evaluations ?? {},
          attempts: options.initialSnapshot?.attemptsUsed ?? 0,
        },
      )
      return {
        root,
        unsubscribe: store.subscribe(() => this.publish()),
        transact: (callback: () => void) => store.transact(callback),
      }
    }
    let opened: ReturnType<typeof open>
    if (options.store) {
      this.ownedStore = undefined
      opened = open(options.store)
    } else {
      this.ownedStore = new FlatDocumentStore()
      opened = open(this.ownedStore)
    }
    this.content = opened.root.content
    this.answers = opened.root.answers as StoredValueOf<AnswersSchema>
    this.feedbacks = opened.root.feedbacks as StoredValueOf<FeedbacksSchema>
    this.evaluations = opened.root.evaluations as StoredValueOf<FeedbacksSchema>
    this.attempts = opened.root.attempts
    this.transact = opened.transact
    this.unsubscribe = opened.unsubscribe
  }

  get mode(): EditorMode {
    return this.currentMode
  }
  get attemptsUsed(): number {
    return this.attempts.get()
  }

  setMode(mode: EditorMode): void {
    if (mode === this.currentMode) return
    this.currentMode = mode
    this.publish()
  }

  private get items(): GradableItem[] {
    return this.worksheet?.items(this.content).filter(isGradableItem) ?? []
  }

  get checked(): boolean {
    const evaluations = this.evaluations.snapshot()
    return this.items.some((item) => Object.hasOwn(evaluations, item.id))
  }

  get checkingEnabled(): boolean {
    const limit = this.worksheet?.maxAttempts(this.content)
    return this.mode === EditorMode.Answering && limit !== undefined && this.items.length > 0
  }

  get attemptsRemain(): boolean {
    const limit = this.worksheet?.maxAttempts(this.content)
    return limit === "unlimited" || (limit !== undefined && this.attemptsUsed < limit)
  }

  get canCheck(): boolean {
    return (
      this.checkingEnabled &&
      this.attemptsRemain &&
      !this.checked &&
      this.items.every((item) => {
        const answer = this.answers.getOrCreate(item.id, () =>
          item.definition.answer.defaultValue(),
        )
        return item.definition.evaluate?.(item, answer)?.hasAnswer
      })
    )
  }

  checkAnswers(): void {
    if (!this.canCheck) return
    // Compute every result before first write: failed grading never consumes attempt.
    const results = this.items.map((item) => {
      const answer = this.answers.getOrCreate(item.id, () => item.definition.answer.defaultValue())
      const result = item.definition.evaluate?.(item, answer)?.grade()
      if (result === undefined || result === null) throw new Error("Grading failed.")
      validateEvaluation(this.feedbackSchema, item.id, result)
      return { id: item.id, result }
    })
    this.operation = true
    try {
      this.transact(() => {
        for (const { id, result } of results) this.evaluations.set(id, result)
        this.attempts.set(this.attemptsUsed + 1)
      })
    } finally {
      this.operation = false
    }
  }

  retry(): void {
    if (!this.checkingEnabled || !this.attemptsRemain || !this.checked) return
    this.operation = true
    try {
      this.transact(() => {
        for (const item of this.items)
          this.answers.set(item.id, item.definition.answer.defaultValue())
        for (const id of Object.keys(this.evaluations.snapshot())) this.evaluations.remove(id)
      })
    } finally {
      this.operation = false
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  getRevision = (): number => this.revision

  dispose(): void {
    this.unsubscribe()
    this.ownedStore?.dispose()
    this.listeners.clear()
  }

  private publish(): void {
    this.revision++
    this.listeners.forEach((listener) => listener())
  }
}
