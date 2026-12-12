import {
  type AnySchema,
  cell,
  type Interaction,
  object,
  openRoot,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredValueOf,
  type TaggedObjectDefinition,
  type BlockDefinition,
} from "@editor/schema"
import { practice } from "@editor/schema/interaction"
import { FlatDocumentStore, type DocumentStore, type NodeRefs } from "@editor/store"

export enum EditorMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
  ReadOnly = "read-only",
}

const attemptsSchema = record(
  cell(
    "attempt count",
    (value): value is number =>
      typeof value === "number" && Number.isSafeInteger(value) && value >= 0,
    0,
  ),
)
const emptySection = record(taggedObject({ type: "empty", fields: {} }))
type EmptySection = typeof emptySection
// Bare Editor exposes shared section operations; concrete editors retain inferred schemas.
type GeneralSection = ReturnType<typeof record<TaggedObjectDefinition<string, {}>>>

type InitialSnapshot<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  content: SnapshotOf<Content>
  answers: SnapshotOf<Answers>
  feedbacks: SnapshotOf<Feedbacks>
  attempts?: SnapshotOf<typeof attemptsSchema>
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
  defaultInteraction?: (content: StoredValueOf<ContentSchema>) => Interaction
  onSubmit?: (data: {
    answers: SnapshotOf<AnswersSchema>
    feedbacks: SnapshotOf<FeedbacksSchema>
    attempts: SnapshotOf<typeof attemptsSchema>
  }) => void
  /** External stores remain owned by the caller. */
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
  readonly attempts: StoredValueOf<typeof attemptsSchema>
  readonly batch: <Result>(commit: () => Result) => Result
  readonly defaultInteraction: () => Interaction
  readonly requestSubmission: (() => void) | undefined
  private readonly ownedStore: FlatDocumentStore | undefined
  private currentMode: EditorMode
  private revision = 0
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void

  constructor(options: EditorOptions<ContentSchema, Refs, AnswersSchema, FeedbacksSchema>) {
    const { schema, mode = EditorMode.EditingContent } = options
    this.currentMode = mode

    const open = <StoreRefs extends NodeRefs>(store: DocumentStore<StoreRefs>) => {
      const answersSchema = options.answersSchema ?? emptySection
      const feedbacksSchema = options.feedbacksSchema ?? emptySection
      const initialSnapshot = options.initialSnapshot ?? {
        content: options.initialContent ?? schema.defaultValue(),
        answers: {},
        feedbacks: {},
      }
      const root = openRoot(
        store,
        object({
          content: schema,
          answers: answersSchema,
          feedbacks: feedbacksSchema,
          attempts: attemptsSchema,
        }),
        { attempts: {}, ...initialSnapshot },
      )
      const batch = <Result>(commit: () => Result) => store.transact(() => commit())
      return { root, batch, unsubscribe: store.subscribe(() => this.publish()) }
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
    // Without explicit section schemas, EditorOptions requires the default empty sections.
    this.answers = opened.root.answers as StoredValueOf<AnswersSchema>
    this.feedbacks = opened.root.feedbacks as StoredValueOf<FeedbacksSchema>
    this.attempts = opened.root.attempts
    this.batch = opened.batch
    this.defaultInteraction = () => options.defaultInteraction?.(this.content) ?? practice
    const { onSubmit } = options
    if (onSubmit)
      this.requestSubmission = () => {
        if (this.mode === EditorMode.Answering) onSubmit(this.learnerSnapshot())
      }
    this.unsubscribe = opened.unsubscribe
  }

  learnerSnapshot(): {
    answers: SnapshotOf<AnswersSchema>
    feedbacks: SnapshotOf<FeedbacksSchema>
    attempts: SnapshotOf<typeof attemptsSchema>
  } {
    return {
      answers: this.answers.snapshot(),
      feedbacks: this.feedbacks.snapshot(),
      attempts: this.attempts.snapshot(),
    }
  }

  get mode(): EditorMode {
    return this.currentMode
  }

  setMode(mode: EditorMode): void {
    if (mode === this.currentMode) return
    this.currentMode = mode
    this.publish()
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
