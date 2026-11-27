import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test"

import { richTextDefinition, type RichTextEditor, type RichTextJSON } from "@editor/rich-text"
import { array, richText } from "@editor/schema"
import { openRoot } from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"
import { Window } from "happy-dom"
import { EditorState, TextSelection } from "prosekit/pm/state"
import { applyAwarenessUpdate, Awareness, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"

import { FlatNodeStore, ReadonlyNodeStore, YjsNodeStore } from "./index.ts"

const options = { definition: richTextDefinition.inline({ marks: { bold: true } }) }

function content(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] }
}

describe("stored rich-text editors", () => {
  const window = new Window()
  const globals = new Map<string, PropertyDescriptor | undefined>()
  const editors: RichTextEditor[] = []
  const docs: Y.Doc[] = []
  const awarenessInstances: Awareness[] = []

  beforeAll(() => {
    for (const key of [
      "window",
      "document",
      "navigator",
      "Node",
      "HTMLElement",
      "MutationObserver",
      "getComputedStyle",
    ]) {
      globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
      Object.defineProperty(globalThis, key, {
        configurable: true,
        writable: true,
        value: Reflect.get(window, key),
      })
    }
  })

  afterEach(() => {
    for (const editor of editors.splice(0)) editor.unmount()
    for (const awareness of awarenessInstances.splice(0)) awareness.destroy()
    for (const doc of docs.splice(0)) doc.destroy()
    document.body.replaceChildren()
  })

  afterAll(async () => {
    await window.happyDOM.close()
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  })

  describeWithStores("editor storage", (getStore) => {
    test("keeps created content independent of caller-owned input", () => {
      const store = getStore()
      const initial = content("Initial")

      const id = store.editor.create({ ...options, defaultContent: initial })
      initial.content?.pop()

      expect(store.editor.get(id, options).getDocJSON()).toEqual(content("Initial"))
    })

    test("rejects an unknown editor ID", () => {
      const store = getStore()

      expect(() => store.editor.get("rich-text:missing", options)).toThrow(
        "Unknown rich-text ID: rich-text:missing.",
      )
    })
  })

  test("flat editors notify for headless content changes, not selection changes", async () => {
    const store = new FlatNodeStore()
    const document = openRoot(store, richText(options), content("Initial"))
    const editor = document.getEditor()
    const observed: RichTextJSON[] = []
    const unsubscribe = store.subscribe(() => observed.push(document.snapshot()))
    const revision = store.getRevision()

    await Promise.resolve()
    expect(observed).toEqual([])
    expect(store.getRevision()).toBe(revision)

    editor.setContent(content("Intermediate"))
    editor.setContent(content("Changed"))
    expect(observed).toEqual([])
    await Promise.resolve()
    expect(document.snapshot()).toEqual(content("Changed"))
    expect(observed).toEqual([content("Changed")])
    expect(store.getRevision()).toBe(revision + 1)

    editor.setContent(content("Temporary"))
    editor.setContent(content("Changed"))
    await Promise.resolve()
    expect(observed).toEqual([content("Changed")])
    expect(store.getRevision()).toBe(revision + 1)

    editor.exec((state, dispatch) => {
      dispatch?.(state.tr.insertText("!", 1))
      return true
    })
    await Promise.resolve()
    expect(observed).toEqual([content("Changed"), content("!Changed")])

    editor.updateState(
      editor.state.apply(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2))),
    )
    await Promise.resolve()
    expect(observed).toHaveLength(2)

    unsubscribe()
    const afterUnsubscribe = store.getRevision()
    editor.setContent(content("After unsubscribe"))
    await Promise.resolve()
    expect(document.snapshot()).toEqual(content("After unsubscribe"))
    expect(observed).toHaveLength(2)
    expect(store.getRevision()).toBeGreaterThan(afterUnsubscribe)
  })

  describeWithStores("mounted edits", (getStore) => {
    test("publishes mounted content and mark changes, not selection changes", async () => {
      const store = getStore()
      const document = openRoot(store, richText(options), content("Initial"))
      const editor = mount(document.getEditor())
      const observed: RichTextJSON[] = []
      const unsubscribe = store.subscribe(() => observed.push(document.snapshot()))

      editor.view.dispatch(editor.state.tr.insertText("!", 1))
      await Promise.resolve()
      expect(document.snapshot()).toEqual(content("!Initial"))
      expect(observed).toEqual([content("!Initial")])

      const afterTyping = store.getRevision()
      editor.view.dispatch(
        editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 2)),
      )
      await Promise.resolve()
      expect(store.getRevision()).toBe(afterTyping)
      expect(observed).toEqual([content("!Initial")])

      const mark = editor.schema.marks.bold!.create()
      editor.view.dispatch(editor.state.tr.addMark(1, 2, mark))
      await Promise.resolve()
      const marked: RichTextJSON = {
        type: "doc",
        content: [
          {
            type: "inlineBlock",
            content: [
              { type: "text", text: "!", marks: [{ type: "bold" }] },
              { type: "text", text: "Initial" },
            ],
          },
        ],
      }
      expect(document.snapshot()).toEqual(marked)
      expect(observed).toEqual([content("!Initial"), marked])
      unsubscribe()
    })
  })

  test("read-only editors permit selection but reject content changes", () => {
    const store = new ReadonlyNodeStore()
    const document = openRoot(store, richText(options), content("Initial"))
    const editor = mount(document.getEditor())
    expect(editor.view.editable).toBe(false)

    expect(() => editor.view.dispatch(editor.state.tr.insertText("!", 1))).toThrow(
      "Storage is read-only.",
    )
    expect(() => editor.setContent(content("Changed"))).toThrow("Storage is read-only.")
    const changed = EditorState.create({
      doc: editor.schema.nodeFromJSON(content("Changed")),
      plugins: editor.state.plugins,
    })
    expect(() => editor.updateState(changed)).toThrow("Storage is read-only.")

    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2)))
    expect(editor.state.selection.from).toBe(2)
    expect(document.snapshot()).toEqual(content("Initial"))
  })

  test("Yjs snapshots refresh unmounted editors after remote changes", () => {
    const firstDoc = createDoc()
    const secondDoc = createDoc()
    const firstStore = createYjsStore(firstDoc)
    const secondStore = createYjsStore(secondDoc)
    const schema = richText(options)
    const first = openRoot(firstStore, schema, content("Initial"))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    const second = openRoot(secondStore, schema, content("Ignored"))
    const cached = second.getEditor()
    mount(cached).unmount()
    const source = mount(first.getEditor())
    source.view.dispatch(source.state.tr.insertText("!", 1))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))

    expect(second.snapshot()).toEqual(content("!Initial"))

    mount(cached)
    expect(cached.getDocJSON()).toEqual(content("!Initial"))
    cached.view.dispatch(cached.state.tr.insertText("?", 1))
    Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))
    expect(first.snapshot()).toEqual(content("?!Initial"))
  })

  test("Yjs remote edits notify once and snapshots leave revisions unchanged", async () => {
    const firstDoc = createDoc()
    const secondDoc = createDoc()
    const firstStore = createYjsStore(firstDoc)
    const secondStore = createYjsStore(secondDoc)
    const schema = richText(options)
    const first = openRoot(firstStore, schema, content("Initial"))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    const second = openRoot(secondStore, schema, content("Ignored"))
    const source = mount(first.getEditor())
    const revision = secondStore.getRevision()
    const observed: RichTextJSON[] = []
    const unsubscribe = secondStore.subscribe(() => observed.push(second.snapshot()))

    source.view.dispatch(source.state.tr.insertText("!", 1))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    expect(observed).toEqual([content("!Initial")])
    expect(secondStore.getRevision()).toBeGreaterThan(revision)

    const afterRemoteEdit = secondStore.getRevision()
    expect(second.snapshot()).toEqual(content("!Initial"))
    await Promise.resolve()
    expect(observed).toEqual([content("!Initial")])
    expect(secondStore.getRevision()).toBe(afterRemoteEdit)

    unsubscribe()
    const beforeUnsubscribedEdit = secondStore.getRevision()
    source.view.dispatch(source.state.tr.insertText("?", 1))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    expect(observed).toHaveLength(1)
    expect(secondStore.getRevision()).toBeGreaterThan(beforeUnsubscribedEdit)
  })

  test("Yjs editors preserve concurrent character edits on both peers", () => {
    const firstDoc = createDoc()
    const secondDoc = createDoc()
    const schema = richText(options)
    const first = openRoot(createYjsStore(firstDoc), schema, content("Seed"))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    const second = openRoot(createYjsStore(secondDoc), schema, content("Ignored"))
    const firstEditor = mount(first.getEditor())
    const secondEditor = mount(second.getEditor())

    firstEditor.view.dispatch(firstEditor.state.tr.insertText("A", 1))
    secondEditor.view.dispatch(secondEditor.state.tr.insertText("B", 1))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))

    const firstSnapshot = first.snapshot()
    expect([content("ABSeed"), content("BASeed")]).toContainEqual(firstSnapshot)
    expect(second.snapshot()).toEqual(firstSnapshot)
  })

  test("Yjs rich-text edits stay scoped across namespaces", () => {
    const doc = createDoc()
    const awareness = new Awareness(doc)
    awarenessInstances.push(awareness)
    const firstStore = new YjsNodeStore({ doc, awareness, storeName: "worksheet:content" })
    const secondStore = new YjsNodeStore({ doc, awareness, storeName: "worksheet:answers" })
    const first = openRoot(firstStore, richText(options), content("Question"))
    const second = openRoot(secondStore, richText(options), content("Answer"))
    const secondRevision = secondStore.getRevision()

    const editor = mount(first.getEditor())
    editor.view.dispatch(editor.state.tr.insertText("!", 1))

    expect(first.snapshot()).toEqual(content("!Question"))
    expect(second.snapshot()).toEqual(content("Answer"))
    expect(secondStore.getRevision()).toBe(secondRevision)
    firstStore.dispose()
    secondStore.dispose()
  })

  test("remote cursors appear only in the corresponding rich-text editor", async () => {
    const sourceDoc = createDoc()
    const targetDoc = createDoc()
    const sourceAwareness = new Awareness(sourceDoc)
    const targetAwareness = new Awareness(targetDoc)
    const sourceStore = new YjsNodeStore({
      doc: sourceDoc,
      awareness: sourceAwareness,
      storeName: "test",
    })
    const targetStore = new YjsNodeStore({
      doc: targetDoc,
      awareness: targetAwareness,
      storeName: "test",
    })
    awarenessInstances.push(sourceAwareness, targetAwareness)
    const schema = array(richText(options))
    const source = openRoot(sourceStore, schema, [content("First"), content("Second")])
    Y.applyUpdate(targetDoc, Y.encodeStateAsUpdate(sourceDoc))
    const target = openRoot(targetStore, schema, [])
    const sourceEditor = mount(source.children()[0]!.getEditor())
    const matchingEditor = mount(target.children()[0]!.getEditor())
    const siblingEditor = mount(target.children()[1]!.getEditor())

    sourceEditor.focus()
    sourceEditor.view.dispatch(
      sourceEditor.state.tr.setSelection(TextSelection.create(sourceEditor.state.doc, 1, 3)),
    )
    applyAwarenessUpdate(
      targetAwareness,
      encodeAwarenessUpdate(sourceAwareness, [sourceAwareness.clientID]),
      "remote",
    )
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(matchingEditor.view.dom.querySelector(".ProseMirror-yjs-cursor")).not.toBeNull()
    expect(siblingEditor.view.dom.querySelector(".ProseMirror-yjs-cursor")).toBeNull()
  })

  function createYjsStore(doc: Y.Doc): YjsNodeStore {
    const awareness = new Awareness(doc)
    awarenessInstances.push(awareness)
    return new YjsNodeStore({ doc, awareness, storeName: "test" })
  }

  function createDoc(): Y.Doc {
    const doc = new Y.Doc()
    docs.push(doc)
    return doc
  }

  function mount(editor: RichTextEditor): RichTextEditor {
    const host = document.createElement("div")
    document.body.append(host)
    editors.push(editor)
    editor.mount(host)
    return editor
  }
})
