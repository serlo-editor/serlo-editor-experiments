import {
  type AnySchema,
  count,
  object,
  openRoot,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredValueOf,
  type TaggedObjectDefinition,
  type BlockDefinition,
} from "@editor/schema"
import { FlatDocumentStore, type DocumentStore } from "@editor/store"

export enum EditorMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}

const emptySection = record(taggedObject({ type: "empty", fields: {} }))
type EmptySection = typeof emptySection
// Bare Editor exposes shared section operations; concrete editors retain inferred schemas.
type GeneralSection = ReturnType<typeof record<TaggedObjectDefinition<string, {}>>>

const attemptsSchema = record(count())
type AttemptsSnapshot = SnapshotOf<typeof attemptsSchema>

/** When each complete answer was last given, in milliseconds since the Unix epoch. */
const answeredAtSchema = record(count())

type DocumentSnapshot<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  content: SnapshotOf<Content>
  answers: SnapshotOf<Answers>
  feedbacks: SnapshotOf<Feedbacks>
  attempts: AttemptsSnapshot
  answeredAt: SnapshotOf<typeof answeredAtSchema>
}

type SectionOptions<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  initialContent?: never
  answersSchema: Answers
  feedbacksSchema: Feedbacks
  initialSnapshot: Omit<DocumentSnapshot<Content, Answers, Feedbacks>, "answeredAt"> &
    Partial<Pick<DocumentSnapshot<Content, Answers, Feedbacks>, "answeredAt">>
}

export type EditorOptions<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema = AnySchema,
  FeedbacksSchema extends AnySchema = AnySchema,
> = {
  schema: ContentSchema
  mode?: EditorMode
  /** External stores remain owned by the caller. */
  store?: DocumentStore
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
  AnswersSchema extends AnySchema = GeneralSection,
  FeedbacksSchema extends AnySchema = GeneralSection,
> {
  readonly content: StoredValueOf<ContentSchema>
  readonly answers: StoredValueOf<AnswersSchema>
  readonly feedbacks: StoredValueOf<FeedbacksSchema>
  readonly attempts: StoredValueOf<typeof attemptsSchema>
  readonly answeredAt: StoredValueOf<typeof answeredAtSchema>
  /**
   * Groups synchronous document writes into a single notification.
   * Finish preparation and validation before calling: writes are not rolled back on error.
   */
  readonly batch: (write: () => void) => void
  private readonly ownedStore: FlatDocumentStore | undefined
  private currentMode: EditorMode
  private revision = 0
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void

  constructor(options: EditorOptions<ContentSchema, AnswersSchema, FeedbacksSchema>) {
    const { schema, mode = EditorMode.EditingContent } = options
    this.currentMode = mode

    let store = options.store
    if (store === undefined) {
      this.ownedStore = new FlatDocumentStore()
      store = this.ownedStore
    }

    const answersSchema = options.answersSchema ?? emptySection
    const feedbacksSchema = options.feedbacksSchema ?? emptySection
    const initialSnapshot = options.initialSnapshot ?? {
      content: options.initialContent ?? schema.defaultValue(),
      answers: {},
      feedbacks: {},
      attempts: {},
    }
    const root = openRoot(
      store,
      object({
        content: schema,
        answers: answersSchema,
        feedbacks: feedbacksSchema,
        attempts: attemptsSchema,
        answeredAt: answeredAtSchema,
      }),
      { answeredAt: {}, ...initialSnapshot },
    )
    this.content = root.content
    // Without explicit section schemas, EditorOptions requires the default empty sections.
    this.answers = root.answers as StoredValueOf<AnswersSchema>
    this.feedbacks = root.feedbacks as StoredValueOf<FeedbacksSchema>
    this.attempts = root.attempts
    this.answeredAt = root.answeredAt
    this.batch = (write) => store.transact(write)
    this.unsubscribe = store.subscribe(() => this.publish())
  }

  snapshot(): DocumentSnapshot<ContentSchema, AnswersSchema, FeedbacksSchema> {
    // A section snapshot can share nested values with the store, e.g. rich-text attributes.
    return structuredClone({
      content: this.content.snapshot(),
      answers: this.answers.snapshot(),
      feedbacks: this.feedbacks.snapshot(),
      attempts: this.attempts.snapshot(),
      answeredAt: this.answeredAt.snapshot(),
    })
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
