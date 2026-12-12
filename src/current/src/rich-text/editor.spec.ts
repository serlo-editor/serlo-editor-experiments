import { describe, expect, test } from "bun:test"

import { mountEditor, useTestDom } from "@editor/test-utils/dom"
import { defineNodeSpec, defineUpdateHandler } from "prosekit/core"

import { createRichTextEditor, richTextDefinition } from "./index.ts"

test("loads default content using caller-provided nodes", () => {
  const defaultContent = {
    type: "doc",
    content: [{ type: "customBlock", content: [{ type: "text", text: "Custom" }] }],
  }
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ blocks: { paragraph: true } }),
    defaultContent,
    extensions: [defineNodeSpec({ name: "customBlock", content: "inline*", group: "block" })],
  })

  expect(editor.getDocJSON()).toEqual(defaultContent)
})

test("changing the original content does not change the document", () => {
  const text = { type: "text", text: "Initial" }
  const editor = createRichTextEditor({
    definition: richTextDefinition.inline(),
    defaultContent: { type: "doc", content: [{ type: "inlineBlock", content: [text] }] },
  })

  text.text = "Changed outside"

  expect(editor.state.doc.textContent).toBe("Initial")
})

describe("mounted editors", () => {
  useTestDom()

  test("notifies both the caller and extensions when the document changes", () => {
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
    mountEditor(editor)
    try {
      editor.view.dispatch(editor.state.tr.insertText("Typed", 1))

      expect(updates).toEqual(["Typed"])
      expect(extensionUpdates).toEqual(["Typed"])
    } finally {
      editor.unmount()
    }
  })
})
