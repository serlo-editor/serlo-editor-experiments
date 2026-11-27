import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test"

import { Window } from "happy-dom"
import { defineNodeSpec, defineUpdateHandler, type Editor, type NodeJSON } from "prosekit/core"

import { createRichTextEditor, richTextDefinition } from "./index.ts"

test("creates an empty inline editor without optional arguments", () => {
  const editor = createRichTextEditor({ definition: richTextDefinition.inline() })

  expect(editor.getDocJSON()).toEqual({ type: "doc", content: [{ type: "inlineBlock" }] })
})

test("loads supplied default content", () => {
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ blocks: { paragraph: true } }),
    defaultContent: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Local" }] }],
    },
  })

  expect(editor.getDocJSON()).toEqual({
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Local" }] }],
  })
})

test("includes caller extensions in the schema used to load default content", () => {
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ blocks: { paragraph: true } }),
    defaultContent: {
      type: "doc",
      content: [{ type: "customBlock", content: [{ type: "text", text: "Custom" }] }],
    },
    extensions: [defineNodeSpec({ name: "customBlock", content: "inline*", group: "block" })],
  })

  expect(editor.getDocJSON()).toEqual({
    type: "doc",
    content: [{ type: "customBlock", content: [{ type: "text", text: "Custom" }] }],
  })
})

test("does not retain caller-owned default content", () => {
  const text = { type: "text", text: "Initial" }
  const content: NodeJSON = { type: "doc", content: [{ type: "inlineBlock", content: [text] }] }
  const editor = createRichTextEditor({
    definition: richTextDefinition.inline(),
    defaultContent: content,
  })

  text.text = "Changed outside"

  expect(editor.getDocJSON()).toEqual({
    type: "doc",
    content: [{ type: "inlineBlock", content: [{ type: "text", text: "Initial" }] }],
  })
})

describe("mounted editors", () => {
  const window = new Window()
  const globals = new Map<string, PropertyDescriptor | undefined>()
  const editors: Editor[] = []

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
    for (const editor of editors) editor.unmount()
    editors.length = 0
    document.body.replaceChildren()
  })

  afterAll(async () => {
    await window.happyDOM.close()
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  })

  test("composes onViewUpdate with extension handlers", () => {
    const updates: string[] = []
    const extensionUpdates: string[] = []
    const editor = createRichTextEditor({
      definition: richTextDefinition.inline(),
      extensions: [
        defineUpdateHandler((view) => {
          extensionUpdates.push(view.state.doc.textContent)
        }),
      ],
      onViewUpdate(view) {
        updates.push(view.state.doc.textContent)
      },
    })
    mount(editor)
    updates.length = 0
    extensionUpdates.length = 0

    editor.view.dispatch(editor.state.tr.insertText("Typed", 1))

    expect(updates).toEqual(["Typed"])
    expect(extensionUpdates).toEqual(["Typed"])
  })

  function mount(editor: Editor) {
    const host = document.createElement("div")
    document.body.append(host)
    editors.push(editor)
    editor.mount(host)
  }
})
