import { createRichTextEditor, type RichTextEditor } from "@editor/rich-text"
import type { JSONValue } from "@editor/utils"
import { defineMountHandler } from "prosekit/core"
import { type Awareness, defineYjs } from "prosekit/extensions/yjs"
import { prosemirrorToYXmlFragment, yXmlFragmentToProseMirrorRootNode } from "y-prosemirror"
import * as Y from "yjs"

import { createEditorSpecificAwareness } from "./editor-scoped-awareness.ts"
import { ChangeTracker } from "./revision-tracker.ts"
import type { NodeKind, DocumentStore, Ref, RichTextId } from "./types.ts"

type YArray = Y.Array<YjsNodeRef>
type YMap = Y.Map<YjsNodeRef>

type YjsNodeRefs = { cell: Y.Map<JSONValue> & Ref; array: YArray & Ref; map: YMap & Ref }
type YjsNodeRef = YjsNodeRefs[NodeKind]

type YjsDocumentStoreContract = DocumentStore<YjsNodeRefs>

export class YjsDocumentStore implements YjsDocumentStoreContract {
  private readonly rootName: string
  private readonly richTextPrefix: string
  private readonly doc: Y.Doc
  private readonly awareness: Awareness
  private readonly editors = new Map<RichTextId, RichTextEditor>()
  private readonly createdKinds = new WeakMap<object, NodeKind>()
  private readonly changes = new ChangeTracker()
  private readonly onAfterTransaction = (transaction: Y.Transaction) => {
    if (this.hasStorageChanges(transaction)) this.changes.publish()
  }

  /** storeName identifies one logical store; shared Y.Doc still shares sync and access policy. */
  constructor(args: { awareness: Awareness; doc: Y.Doc; storeName: string }) {
    this.rootName = `${args.storeName}:root`
    this.richTextPrefix = `${args.storeName}:rich-text:`
    this.doc = args.doc
    this.awareness = args.awareness

    // Store follows document lifetime; track local and remote changes without subscribers.
    this.doc.on("afterTransaction", this.onAfterTransaction)
  }

  nodeKind(ref: Ref): NodeKind | undefined {
    if (typeof ref === "object" && ref !== null) {
      const created = this.createdKinds.get(ref)
      if (created !== undefined) return created
    }
    if (ref instanceof Y.Array) return "array"
    if (!(ref instanceof Y.Map)) return undefined
    // Cells have exactly one JSON value; map entries are Yjs node references.
    if (ref.size === 1 && ref.has("value") && !(ref.get("value") instanceof Y.AbstractType)) {
      return "cell"
    }
    return "map"
  }

  readonly cell: YjsDocumentStoreContract["cell"] = {
    create: (value) => {
      const ref = new Y.Map<JSONValue>([["value", value]]) as YjsNodeRefs["cell"]
      this.createdKinds.set(ref, "cell")
      return ref
    },
    get: (ref) => {
      const value = ref.get("value")
      if (value === undefined) {
        throw new Error("Cell value absent.")
      }
      return value
    },
    set: (ref, value) => {
      if (!Object.is(ref.get("value"), value)) ref.set("value", value)
    },
  }

  readonly array: YjsDocumentStoreContract["array"] = {
    create: (items) => {
      const ref = Y.Array.from([...items]) as YjsNodeRefs["array"]
      this.createdKinds.set(ref, "array")
      return ref
    },
    get: (ref) => ref.toArray(),
    insert: (ref, index, item) => ref.insert(index, [item]),
    remove: (ref, index) => ref.delete(index, 1),
  }

  readonly map: YjsDocumentStoreContract["map"] = {
    create: (fields) => {
      const ref = new Y.Map<YjsNodeRef>(Object.entries(fields)) as YjsNodeRefs["map"]
      this.createdKinds.set(ref, "map")
      return ref
    },
    get: (ref) => Object.fromEntries(ref.entries()),
    getField: (ref, field) => ref.get(field),
    set: (ref, field, item) => {
      if (ref.get(field) !== item) ref.set(field, item)
    },
    remove: (ref, field) => ref.delete(field),
  }

  readonly editor: YjsDocumentStoreContract["editor"] = {
    create: (options) => {
      // Validate against the combined schema before writing anything to Yjs.
      const editor = createRichTextEditor(options)
      editor.state.doc.check()
      const id: RichTextId = `rich-text:${crypto.randomUUID()}`
      this.transact(() => {
        prosemirrorToYXmlFragment(editor.state.doc, this.doc.getXmlFragment(this.fragmentName(id)))
      })
      return id
    },

    get: (id, config) => {
      const name = this.fragmentName(id)
      if (!this.doc.share.has(name)) throw new Error(`Unknown rich-text ID: ${id}.`)
      const fragment = this.doc.getXmlFragment(name)
      let editor = this.editors.get(id)
      if (!editor) {
        editor = createRichTextEditor({
          ...config,
          extensions: [
            ...(config.extensions ?? []),
            defineYjs({
              doc: this.doc,
              fragment,
              awareness: createEditorSpecificAwareness(`${this.rootName}:${id}`, this.awareness),
            }),
            defineSafeYjsTeardown(),
          ],
        })
        this.editors.set(id, editor)
      }

      refreshUnmountedEditor(editor, fragment)
      return editor
    },
  }

  readonly root: YjsDocumentStoreContract["root"] = {
    getOrCreate: (create) => {
      const root = this.doc.getMap<YjsNodeRef>(this.rootName)
      const existing = root.get("value")
      if (existing !== undefined) return existing

      const ref = create()
      if (root.get("value") !== ref) root.set("value", ref)
      return ref
    },
  }

  getRevision(): number {
    return this.changes.getRevision()
  }

  subscribe(listener: () => void): () => void {
    return this.changes.subscribe(listener)
  }

  dispose(): void {
    this.doc.off("afterTransaction", this.onAfterTransaction)
    for (const editor of this.editors.values()) editor.unmount()
    this.editors.clear()
    this.changes.dispose()
  }

  transact<T>(callback: () => T): T {
    return this.doc.transact(() => callback())
  }

  private fragmentName(id: RichTextId): string {
    return `${this.richTextPrefix}${id}`
  }

  private hasStorageChanges(transaction: Y.Transaction): boolean {
    for (const [name, type] of this.doc.share) {
      if (name !== this.rootName && !name.startsWith(this.richTextPrefix)) continue
      if (transaction.changed.has(type) || transaction.changedParentTypes.has(type)) return true
    }
    return false
  }
}

function defineSafeYjsTeardown() {
  // y-prosemirror 1.3.7 can dispatch queued cursor metadata after teardown.
  return defineMountHandler((view) => {
    const dispatch = view.dispatch.bind(view)
    view.dispatch = (transaction) => {
      if (!view.isDestroyed) dispatch(transaction)
    }
  })
}

function refreshUnmountedEditor(editor: RichTextEditor, fragment: Y.XmlFragment): void {
  if (editor.mounted) return

  // Yjs view bindings are inactive while unmounted. Refresh local state only;
  // opening/snapshotting must never initialize or overwrite the shared fragment.
  const currentDoc =
    fragment.length === 0
      ? editor.schema.topNodeType.createAndFill()
      : yXmlFragmentToProseMirrorRootNode(fragment, editor.schema)
  if (!currentDoc) throw new Error("Cannot create empty rich-text document.")
  currentDoc.check()
  if (!editor.state.doc.eq(currentDoc)) {
    editor.updateState(
      editor.state.apply(
        editor.state.tr.replaceWith(0, editor.state.doc.content.size, currentDoc.content),
      ),
    )
  }
}
