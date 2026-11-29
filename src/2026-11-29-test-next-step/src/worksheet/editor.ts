import {
  type AnySchema,
  record,
  taggedObject,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { FlatDocumentStore, type DocumentStore, type NodeRefs } from "@editor/store"

import { openWorksheet, type Worksheet, WorksheetMode } from "./worksheet.ts"

export interface EditorOptions<Schema extends AnySchema, Refs extends NodeRefs> {
  schema: Schema
  mode?: WorksheetMode
  /** External stores remain owned by the caller. */
  store?: DocumentStore<Refs>
  initialContent?: SnapshotOf<Schema>
}

/** Owns its default flat store; caller owns any supplied store. */
export class Editor<ContentSchema extends AnySchema = AnySchema, Refs extends NodeRefs = NodeRefs> {
  readonly content: StoredValueOf<ContentSchema>
  readonly answers: Worksheet["answers"]
  readonly feedbacks: Worksheet["feedbacks"]
  private readonly worksheet: Worksheet<StoredValueOf<ContentSchema>>
  private readonly ownedStore: FlatDocumentStore | undefined
  private currentMode: WorksheetMode
  private revision = 0
  private readonly listeners = new Set<() => void>()
  private readonly unsubscribe: () => void

  constructor({
    schema,
    mode = WorksheetMode.EditingContent,
    initialContent = schema.defaultValue(),
    store,
  }: EditorOptions<ContentSchema, Refs>) {
    const emptyEntry = taggedObject({ type: "empty", fields: {} })
    const open = <StoreRefs extends NodeRefs>(documentStore: DocumentStore<StoreRefs>) =>
      openWorksheet({
        mode,
        store: documentStore,
        contentSchema: schema,
        answersSchema: record(emptyEntry),
        feedbacksSchema: record(emptyEntry),
        initialSnapshot: { content: initialContent, answers: {}, feedbacks: {} },
      })
    if (store) {
      this.ownedStore = undefined
      this.worksheet = open(store)
    } else {
      this.ownedStore = new FlatDocumentStore()
      this.worksheet = open(this.ownedStore)
    }
    this.content = this.worksheet.content
    this.answers = this.worksheet.answers
    this.feedbacks = this.worksheet.feedbacks
    this.currentMode = mode
    this.unsubscribe = this.worksheet.subscribe(() => this.publish())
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
    this.worksheet.dispose()
    this.ownedStore?.dispose()
    this.listeners.clear()
  }

  private publish(): void {
    this.revision++
    this.listeners.forEach((listener) => listener())
  }
}
