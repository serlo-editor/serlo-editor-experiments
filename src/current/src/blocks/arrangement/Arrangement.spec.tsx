import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"
import { flushSync } from "react-dom"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { Worksheet } from "../worksheet/Worksheet.tsx"

useTestDom()

test("adding the first exercise reveals the saved practice policy", () => {
  const editor = new Editor({
    schema: Worksheet,
    mode: EditorMode.EditingContent,
    initialContent: Worksheet.createSnapshot({
      policy: { type: "practice", retries: 3 },
      items: [RichTextBlock.defaultValue()],
    }),
  })
  using page = mountEditorView(editor)
  expect(page.host.querySelector("select")).toBeNull()

  flushSync(() => editor.content.items.insertBefore(undefined, MultipleChoice.defaultValue()))

  expect(page.control<HTMLSelectElement>("select").value).toBe("limited")
  expect(page.control<HTMLInputElement>('input[type="number"]').value).toBe("3")
})
