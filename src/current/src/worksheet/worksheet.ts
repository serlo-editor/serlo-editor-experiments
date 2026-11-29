import {
  type AnySchema,
  object,
  type SnapshotOf,
  type StoredRecord,
  type StoredValue,
  type StoredValueOf,
  openRoot,
  type TaggedObjectDefinition,
} from "@editor/schema"
import type { NodeRefs, NodeStore } from "@editor/store"
import { useCallback, useState, useSyncExternalStore } from "react"

export enum WorksheetMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}

export interface WorksheetOptions<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
> {
  /** Controls presentation only; all sections remain writable. */
  mode: WorksheetMode
  /** Application selects backend and provides a unique root name for shared Y.Doc. */
  createStore: () => NodeStore<Refs>
  contentSchema: ContentSchema
  answersSchema: AnswersSchema
  feedbacksSchema: FeedbacksSchema
  initialSnapshot: {
    content: SnapshotOf<ContentSchema>
    answers: SnapshotOf<AnswersSchema>
    feedbacks: SnapshotOf<FeedbacksSchema>
  }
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
  /** Releases the store opened by this worksheet, not caller-owned Y.Doc or awareness. */
  dispose(): void
}

export function useWorksheetSession<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
>(options: WorksheetOptions<ContentSchema, AnswersSchema, FeedbacksSchema, Refs>) {
  const [worksheet, setWorksheet] = useState(() => openWorksheet(options))

  const revision = useSyncExternalStore(
    worksheet.subscribe,
    worksheet.getRevision,
    worksheet.getRevision,
  )

  const switchMode = useCallback((nextMode: WorksheetMode) => {
    setWorksheet((current) =>
      current.mode === nextMode ? current : { ...current, mode: nextMode },
    )
  }, [])

  return { worksheet, revision, switchMode }
}

export function openWorksheet<
  ContentSchema extends AnySchema,
  AnswersSchema extends AnySchema,
  FeedbacksSchema extends AnySchema,
  Refs extends NodeRefs,
>({
  mode,
  createStore,
  contentSchema,
  answersSchema,
  feedbacksSchema,
  initialSnapshot,
}: WorksheetOptions<ContentSchema, AnswersSchema, FeedbacksSchema, Refs>): Worksheet<
  StoredValueOf<ContentSchema>,
  StoredValueOf<AnswersSchema>,
  StoredValueOf<FeedbacksSchema>
> {
  const store = createStore()
  const root = openRoot(
    store,
    object({ content: contentSchema, answers: answersSchema, feedbacks: feedbacksSchema }),
    initialSnapshot,
  )
  const listeners = new Set<() => void>()
  const unsubscribe = store.subscribe(() => {
    listeners.forEach((listener) => listener())
  })

  return {
    mode,
    content: root.content,
    answers: root.answers,
    feedbacks: root.feedbacks,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getRevision() {
      return store.getRevision()
    },
    dispose() {
      unsubscribe()
      listeners.clear()
      store.dispose()
    },
  }
}
