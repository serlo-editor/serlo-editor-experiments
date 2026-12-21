import {
  type AnySchema,
  count,
  object,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredValueOf,
  type TaggedObjectDefinition,
  type BlockDefinition,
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
// Bare Editor exposes shared section operations; concrete editors retain inferred schemas.
type GeneralSection = ReturnType<typeof record<TaggedObjectDefinition<string, {}>>>

const attemptsSchema = record(count())
type AttemptsSnapshot = SnapshotOf<typeof attemptsSchema>

type DocumentSnapshot<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  content: SnapshotOf<Content>
  answers: SnapshotOf<Answers>
  feedbacks: SnapshotOf<Feedbacks>
  attempts: AttemptsSnapshot
}

type SectionOptions<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = {
  initialContent?: never
  answersSchema: Answers
  feedbacksSchema: Feedbacks
  initialSnapshot: DocumentSnapshot<Content, Answers, Feedbacks>
}

export type EditorOptions<
  ContentSchema extends AnySchema,
  Refs extends NodeRefs = NodeRefs,
  AnswersSchema extends AnySchema = AnySchema,
  FeedbacksSchema extends AnySchema = AnySchema,
> = {
  schema: ContentSchema
  mode?: EditorMode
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
  readonly resetContent: () => void
  readonly answers: StoredValueOf<AnswersSchema>
  readonly feedbacks: StoredValueOf<FeedbacksSchema>
  readonly attempts: StoredValueOf<typeof attemptsSchema>
  /**
   * Groups synchronous document writes into a single notification.
   * Finish preparation and validation before calling: writes are not rolled back on error.
   */
  readonly batch: (write: () => void) => void
  private readonly readContent: () => StoredValueOf<ContentSchema>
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
        attempts: {},
      }
      const rootSchema = object({
        content: schema,
        answers: answersSchema,
        feedbacks: feedbacksSchema,
        attempts: attemptsSchema,
      })
      const ref = store.root.getOrCreate(() =>
        rootSchema.create(store, structuredClone(initialSnapshot)),
      )
      const root = rootSchema.bind(store, ref)
      return {
        root,
        resetContent: () =>
          store.transact((write) => {
            // Replace the entire content subtree, so concurrent resets cannot mix records.
            write.map.set(
              ref,
              "content",
              schema.create(store, structuredClone(initialSnapshot.content)),
            )
          }),
        batch: (write: () => void) => store.transact(() => write()),
        subscribe: () => store.subscribe(() => this.publish()),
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
    this.readContent = () => opened.root.content
    this.resetContent = opened.resetContent
    // Without explicit section schemas, EditorOptions requires the default empty sections.
    this.answers = opened.root.answers as StoredValueOf<AnswersSchema>
    this.feedbacks = opened.root.feedbacks as StoredValueOf<FeedbacksSchema>
    this.attempts = opened.root.attempts
    this.batch = opened.batch
    this.unsubscribe = opened.subscribe()
  }

  get content(): StoredValueOf<ContentSchema> {
    return this.readContent()
  }

  snapshot(): DocumentSnapshot<ContentSchema, AnswersSchema, FeedbacksSchema> {
    // A section snapshot can share nested values with the store, e.g. rich-text attributes.
    return structuredClone({
      content: this.content.snapshot(),
      answers: this.answers.snapshot(),
      feedbacks: this.feedbacks.snapshot(),
      attempts: this.attempts.snapshot(),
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
