import { expect, test } from "bun:test"

import { Window } from "happy-dom"
import { TextSelection } from "prosekit/pm/state"

import { createRichTextEditor, richText } from "./index.ts"

test.each([
  { key: "Backspace", selected: 0 },
  { key: "Delete", selected: 1 },
])("$key in an empty line between images joins them", async ({ key, selected }) => {
  const window = new Window()
  const keys = [
    "window",
    "document",
    "navigator",
    "Node",
    "HTMLElement",
    "MutationObserver",
    "KeyboardEvent",
  ]
  const globals = keys.map(
    (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
  )
  for (const name of keys) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value: Reflect.get(window, name),
    })
  }
  const editor = createRichTextEditor({
    definition: richText.block({ blocks: { paragraph: true, image: true } }),
    defaultContent: {
      type: "doc",
      content: [
        { type: "image", attrs: { src: "a" } },
        { type: "paragraph" },
        { type: "image", attrs: { src: "b" } },
      ],
    },
  })
  const host = document.createElement("div")
  document.body.append(host)
  try {
    editor.mount(host)
    const { view } = editor
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 2)))
    view.someProp("handleKeyDown", (handle) => handle(view, new KeyboardEvent("keydown", { key })))

    expect(view.state.doc.content.childCount).toBe(2)
    expect(view.state.selection.from).toBe(selected)
  } finally {
    editor.unmount()
    await window.happyDOM.close()
    for (const [name, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else Reflect.deleteProperty(globalThis, name)
    }
  }
})
