import {
  type AnySchema,
  object,
  openRoot,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredRecord,
  type StoredValue,
  type StoredValueOf,
  type TaggedObjectDefinition,
  type BlockDefinition,
} from "@editor/schema"
import { FlatDocumentStore, type DocumentStore, type NodeRefs } from "@editor/store"
import { useState, useSyncExternalStore } from "react"

export enum WorksheetMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}

const emptySection = record(taggedObject({ type: "empty", fields: {} }))
type EmptySection = typeof emptySection
// Bare Editor exposes shared section operations; concrete editors retain inferred schemas.
type GeneralSection = ReturnType<typeof record<TaggedObjectDefinition<string, {}>>>

type InitialSnapshot<
  Content extends AnySchema,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
> = { content: SnapshotOf<Content>; answers: SnapshotOf<Answers>; feedbacks: SnapshotOf<Feedbacks> }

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
  mode?: WorksheetMode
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
  private readonly ownedStore: FlatDocumentStore | undefined
  private currentMode: WorksheetMode
  private revision = 0
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void

  constructor(options: EditorOptions<ContentSchema, Refs, AnswersSchema, FeedbacksSchema>) {
    const { schema, mode = WorksheetMode.EditingContent } = options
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
        object({ content: schema, answers: answersSchema, feedbacks: feedbacksSchema }),
        initialSnapshot,
      )
      return { root, unsubscribe: store.subscribe(() => this.publish()) }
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
    this.unsubscribe = opened.unsubscribe
  }

  get mode(): WorksheetMode {
    return this.currentMode
  }

  setMode(mode: WorksheetMode): void {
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

export interface WorksheetOptions<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
> {
  /** Controls presentation only; all sections remain writable. */
  mode: WorksheetMode
  /** Caller owns this store and its lifetime. */
  store: DocumentStore<Refs>
  contentSchema: ContentSchema
  answersSchema: AnswersSchema
  feedbacksSchema: FeedbacksSchema
  initialSnapshot: InitialSnapshot<ContentSchema, AnswersSchema, FeedbacksSchema>
}

export interface Worksheet<
  Content extends StoredValue = StoredValue,
  Answers extends StoredRecord<TaggedObjectDefinition<string, {}>> = StoredRecord<
    TaggedObjectDefinition<string, {}>
  >,
  Feedbacks extends StoredRecord<TaggedObjectDefinition<string, {}>> = StoredRecord<
    TaggedObjectDefinition<string, {}>
  >,
> {
  mode: WorksheetMode
  content: Content
  answers: Answers
  feedbacks: Feedbacks
  subscribe(listener: () => void): () => void
  getRevision(): number
  /** Detaches worksheet listeners; caller remains responsible for disposing the store. */
  dispose(): void
}

/** Compatibility entrypoint for existing worksheet callers. */
export function openWorksheet<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
>({
  contentSchema,
  ...options
}: WorksheetOptions<ContentSchema, AnswersSchema, FeedbacksSchema, Refs>) {
  return new Editor({ schema: contentSchema, ...options })
}

/** Compatibility hook for existing worksheet callers. */
export function useWorksheetSession<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
>(options: WorksheetOptions<ContentSchema, AnswersSchema, FeedbacksSchema, Refs>) {
  const [worksheet] = useState(() => openWorksheet(options))
  const revision = useSyncExternalStore(
    worksheet.subscribe,
    worksheet.getRevision,
    worksheet.getRevision,
  )
  return { worksheet, revision, switchMode: (mode: WorksheetMode) => worksheet.setMode(mode) }
}
