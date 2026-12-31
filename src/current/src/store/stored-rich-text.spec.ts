import { describe, expect, test } from "bun:test"
import { setImmediate } from "node:timers/promises"

import { richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { array, openRoot, richText } from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"
import { mountEditor, useTestDom } from "@editor/test-utils/dom"
import { createPeer } from "@editor/test-utils/yjs-peer"
import { isApple } from "prosekit/core"
import { TextSelection } from "prosekit/pm/state"

import { type DocumentStore, FlatDocumentStore } from "./index.ts"

const options = { definition: richTextDefinition.inline({ marks: { bold: true } }) }
const schema = richText(options)

describeWithStores("editor storage", (getStore) => {
  test("rejects an unknown editor ID", () => {
    expect(() => getStore().editor.get("rich-text:missing", options)).toThrow(Error)
  })
})

test("headless flat editors publish only changes to content", async () => {
  const store = new FlatDocumentStore()
  const root = openRoot(store, schema, content("Initial"))
  const editor = root.getEditor()
  const observed: RichTextJSON[] = []
  store.subscribe(() => observed.push(root.snapshot()))

  const replaced = nextChange(store)
  editor.setContent(content("Changed"))
  await replaced
  expect(observed).toEqual([content("Changed")])

  editor.setContent(content("Changed"))
  editor.updateState(
    editor.state.apply(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 2))),
  )
  await setImmediate()
  expect(observed).toEqual([content("Changed")])

  const inserted = nextChange(store)
  editor.exec((state, dispatch) => {
    dispatch?.(state.tr.insertText("!", 1))
    return true
  })
  await inserted
  expect(observed).toEqual([content("Changed"), content("!Changed")])
  store.dispose()
})

describe("mounted rich-text editors", () => {
  useTestDom()

  describeWithStores("local edits", (getStore) => {
    test("typing and formatting publish changes, selecting text does not", async () => {
      const store = getStore()
      const root = openRoot(store, schema, content("Hi"))
      const editor = mountEditor(root.getEditor())
      const observed: RichTextJSON[] = []
      store.subscribe(() => observed.push(root.snapshot()))

      const typed = nextChange(store)
      editor.view.dispatch(editor.state.tr.insertText("!", 3))
      await typed
      expect(observed).toEqual([content("Hi!")])

      editor.view.dispatch(
        editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 4)),
      )
      await setImmediate()
      expect(observed).toEqual([content("Hi!")])

      const formatted = nextChange(store)
      editor.view.dispatch(editor.state.tr.addMark(1, 4, editor.schema.marks.bold!.create()))
      await formatted
      expect(observed).toEqual([
        content("Hi!"),
        {
          type: "doc",
          content: [
            {
              type: "inlineBlock",
              content: [{ type: "text", text: "Hi!", marks: [{ type: "bold" }] }],
            },
          ],
        },
      ])
    })
  })

  describeWithStores("history", (getStore) => {
    test("keyboard shortcuts undo and redo typing", () => {
      const root = openRoot(getStore(), schema, content("Hi"))
      const editor = mountEditor(root.getEditor())
      const press = (key: string, shiftKey = false) => {
        const event = new window.KeyboardEvent("keydown", {
          key,
          shiftKey,
          ctrlKey: !isApple,
          metaKey: isApple,
        })
        editor.view.someProp("handleKeyDown", (handle) => handle(editor.view, event))
      }

      editor.view.dispatch(editor.state.tr.insertText("!", 3))
      press("z")
      expect(root.snapshot()).toEqual(content("Hi"))
      press("Z", true)
      expect(root.snapshot()).toEqual(content("Hi!"))
    })
  })

  test("remote edits notify once and remain editable after remounting", () => {
    using alice = createPeer()
    using bob = createPeer()
    const first = openRoot(alice.openStore(), schema, content("Initial"))
    bob.syncFrom(alice)
    const store = bob.openStore()
    const second = openRoot(store, schema, schema.defaultValue())
    const editor = mountEditor(second.getEditor())
    editor.unmount()
    const observed: RichTextJSON[] = []
    store.subscribe(() => observed.push(second.snapshot()))

    const source = mountEditor(first.getEditor())
    source.view.dispatch(source.state.tr.insertText("!", 1))
    bob.syncFrom(alice)

    expect(observed).toEqual([content("!Initial")])

    mountEditor(editor)
    expect(editor.getDocJSON()).toEqual(content("!Initial"))
    editor.view.dispatch(editor.state.tr.insertText("?", 1))
    alice.syncFrom(bob)
    expect(first.snapshot()).toEqual(content("?!Initial"))
  })

  test("both peers keep concurrent edits at the same position", () => {
    using alice = createPeer()
    using bob = createPeer()
    const first = openRoot(alice.openStore(), schema, content("Seed"))
    bob.syncFrom(alice)
    const second = openRoot(bob.openStore(), schema, schema.defaultValue())
    const a = mountEditor(first.getEditor())
    const b = mountEditor(second.getEditor())

    a.view.dispatch(a.state.tr.insertText("A", 1))
    b.view.dispatch(b.state.tr.insertText("B", 1))
    bob.syncFrom(alice)
    alice.syncFrom(bob)

    expect([content("ABSeed"), content("BASeed")]).toContainEqual(first.snapshot())
    expect(second.snapshot()).toEqual(first.snapshot())
  })

  test("editing a question leaves answers in another namespace unchanged", () => {
    using peer = createPeer()
    const answers = peer.openStore("worksheet:answers")
    const question = openRoot(peer.openStore("worksheet:content"), schema, content("Question"))
    const answer = openRoot(answers, schema, content("Answer"))
    const observed: RichTextJSON[] = []
    answers.subscribe(() => observed.push(answer.snapshot()))

    const editor = mountEditor(question.getEditor())
    editor.view.dispatch(editor.state.tr.insertText("!", 1))

    expect(question.snapshot()).toEqual(content("!Question"))
    expect(answer.snapshot()).toEqual(content("Answer"))
    expect(observed).toEqual([])
  })

  test("a remote cursor labels only the corresponding editor", async () => {
    using alice = createPeer()
    using bob = createPeer()
    const fields = array(schema)
    const source = openRoot(alice.openStore(), fields, [content("First"), content("Second")])
    bob.syncFrom(alice)
    const target = openRoot(bob.openStore(), fields, [])
    const editor = mountEditor(source.children()[0]!.getEditor())
    const matching = mountEditor(target.children()[0]!.getEditor())
    const sibling = mountEditor(target.children()[1]!.getEditor())

    alice.awareness.setLocalStateField("user", { name: "Alice" })
    editor.focus()
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, 1, 3)))
    bob.syncPresenceFrom(alice)

    await waitForText(matching.view.dom, "Alice")
    expect(sibling.view.dom.textContent).not.toContain("Alice")
  })
})

function nextChange(store: Pick<DocumentStore, "subscribe">) {
  return new Promise<void>((resolve) => {
    const unsubscribe = store.subscribe(() => {
      unsubscribe()
      resolve()
    })
  })
}

function waitForText(element: HTMLElement, text: string) {
  return new Promise<void>((resolve) => {
    const observer = new MutationObserver(check)
    observer.observe(element, { childList: true, characterData: true, subtree: true })
    check()

    function check() {
      if (!element.textContent.includes(text)) return
      observer.disconnect()
      resolve()
    }
  })
}

function content(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] }
}
