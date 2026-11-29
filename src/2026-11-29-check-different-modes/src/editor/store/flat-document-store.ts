import { createRichTextEditor, type RichTextEditor } from "@editor/rich-text"
import type { Branded, JSONValue } from "@editor/utils"
import { definePlugin } from "prosekit/core"
import type { Node as ProseMirrorNode } from "prosekit/pm/model"
import { Plugin } from "prosekit/pm/state"

import { withWriter } from "./guarded-writer.ts"
import { ChangeTracker } from "./revision-tracker.ts"
import type { NodeKind, DocumentStore, NodeWriter, Ref, RichTextId } from "./types.ts"

type FlatNodeRefs = {
  [Kind in NodeKind]: Ref & Branded<string, Kind>
}
type FlatNodeRef = FlatNodeRefs[NodeKind]

type FlatDocumentStoreContract = DocumentStore<FlatNodeRefs>

export class FlatDocumentStore implements FlatDocumentStoreContract {
  private readonly editors = new Map<RichTextId, RichTextEditor>()
  private readonly changes = new ChangeTracker()
  private rootRef: FlatNodeRef | undefined

  private readonly cellTable = new ReferenceTable<"cell", JSONValue>(() => this.changes.publish())
  private readonly arrayTable = new ReferenceTable<"array", readonly FlatNodeRef[]>(() =>
    this.changes.publish(),
  )
  private readonly mapTable = new ReferenceTable<"map", Readonly<Record<string, FlatNodeRef>>>(() =>
    this.changes.publish(),
  )

  readonly cell: FlatDocumentStoreContract["cell"] = {
    create: (value) => this.cellTable.create(value),
    get: (ref) => this.cellTable.get(ref),
  }

  readonly array: FlatDocumentStoreContract["array"] = {
    create: (items) => this.arrayTable.create(items),
    get: (ref) => this.arrayTable.get(ref),
  }

  readonly map: FlatDocumentStoreContract["map"] = {
    create: (fields) => this.mapTable.create(fields),
    get: (ref) => this.mapTable.get(ref),
    getField: (ref, field) => {
      const fields = this.mapTable.get(ref)
      return Object.hasOwn(fields, field) ? fields[field] : undefined
    },
  }

  readonly editor: FlatDocumentStoreContract["editor"] = {
    create: (options) => {
      const id: RichTextId = `rich-text:${crypto.randomUUID()}`
      let editor: RichTextEditor | undefined
      let lastPublishedDoc: ProseMirrorNode | undefined
      let changeScheduled = false

      // Plugin state hooks also run for headless commands and setContent(). Notify
      // after state installation, coalescing changes within one microtask.
      const scheduleChange = () => {
        if (changeScheduled) return
        changeScheduled = true
        queueMicrotask(() => {
          changeScheduled = false
          if (!editor || !lastPublishedDoc || lastPublishedDoc.eq(editor.state.doc)) return
          lastPublishedDoc = editor.state.doc
          this.changes.publish()
        })
      }

      editor = createRichTextEditor({
        ...options,
        extensions: [
          ...(options.extensions ?? []),
          definePlugin(
            new Plugin({
              state: {
                init() {
                  scheduleChange()
                  return null
                },
                apply(transaction) {
                  if (transaction.docChanged) scheduleChange()
                  return null
                },
              },
            }),
          ),
        ],
      })
      lastPublishedDoc = editor.state.doc
      lastPublishedDoc.check()
      this.editors.set(id, editor)
      return id
    },

    get: (id, _config) => {
      const editor = this.editors.get(id)

      // Since the FlatDocumentStore is only used in a single editor instance (no multiuser
      // collaboration), we can assume that each queried editor was previously created by
      // editor.create(). If the editor is not found, it means a deeper problem
      // in the code.
      if (!editor) throw new Error(`Unknown rich-text ID: ${id}.`)
      return editor
    },
  }

  readonly root: FlatDocumentStoreContract["root"] = {
    getOrCreate: (create) => this.transact((write) => this.rootRef ?? write.root.save(create())),
  }

  getRevision(): number {
    return this.changes.getRevision()
  }

  subscribe(listener: () => void): () => void {
    return this.changes.subscribe(listener)
  }

  dispose(): void {
    this.changes.dispose()
    for (const editor of this.editors.values()) editor.unmount()
    this.editors.clear()
  }

  transact<T>(callback: (write: NodeWriter<FlatNodeRefs>) => T): T {
    return this.changes.batch(() => withWriter(this.writer, callback))
  }

  private readonly writer: NodeWriter<FlatNodeRefs> = {
    cell: { set: (ref, value) => this.cellTable.applyUpdate(ref, () => value) },
    array: {
      remove: (ref, index) => {
        this.arrayTable.applyUpdate(ref, (items) => [
          ...items.slice(0, index),
          ...items.slice(index + 1),
        ])
      },
      insert: (ref, index, item) => {
        this.arrayTable.applyUpdate(ref, (items) => [
          ...items.slice(0, index),
          item,
          ...items.slice(index),
        ])
      },
    },
    map: {
      set: (ref, field, item) => {
        this.mapTable.applyUpdate(ref, (fields) =>
          fields[field] === item ? fields : { ...fields, [field]: item },
        )
      },
      remove: (ref, field) => {
        this.mapTable.applyUpdate(ref, (previousFields) => {
          if (!Object.hasOwn(previousFields, field)) return previousFields
          const fields = { ...previousFields }
          delete fields[field]
          return fields
        })
      },
    },
    root: {
      save: (ref) => {
        if (!this.cellTable.has(ref) && !this.arrayTable.has(ref) && !this.mapTable.has(ref)) {
          throw new Error(`Reference with key ${ref} does not exist.`)
        }
        if (this.rootRef !== ref) {
          this.rootRef = ref
          this.changes.publish()
        }
        return ref
      },
    },
  }
}

class ReferenceTable<Kind extends NodeKind, Value extends JSONValue> {
  private static counter = 0
  private readonly table = new Map<FlatNodeRefs[Kind], Value>()

  constructor(private readonly onChange: () => void) {}

  create(value: Value): FlatNodeRefs[Kind] {
    const ref = `node:${ReferenceTable.counter++}` as FlatNodeRefs[Kind]
    this.table.set(ref, value)
    return ref
  }

  get(ref: FlatNodeRefs[Kind]): Value {
    const value = this.table.get(ref)
    if (value === undefined) {
      throw new Error(`Value with key ${ref} does not exist.`)
    }
    return value
  }

  applyUpdate(ref: FlatNodeRefs[Kind], updater: (previousValue: Value) => Value): void {
    const previousValue = this.get(ref)
    const value = updater(previousValue)
    if (Object.is(previousValue, value)) return
    this.table.set(ref, value)
    this.onChange()
  }

  has(ref: FlatNodeRef): boolean {
    return this.table.has(ref as FlatNodeRefs[Kind])
  }
}
