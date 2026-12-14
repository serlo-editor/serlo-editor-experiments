import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { type SnapshotOf } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { Worksheet } from "./Worksheet.tsx"

const introduction = RichTextBlock.createSnapshot({
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Einleitung" }] }],
  },
})

useTestDom()

test("a new worksheet starts with one rich-text block", () => {
  expect(Worksheet.defaultValue().items).toEqual([
    { id: expect.any(String), type: "text", content: RichTextBlock.fields.content.defaultValue() },
  ])
})

test("a text-only worksheet defaults to unlimited practice and renders without learner writes", () => {
  const content = { ...Worksheet.defaultValue(), items: [introduction] }
  const editor = new Editor({
    schema: Worksheet,
    initialContent: content,
    mode: EditorMode.Answering,
  })
  const host = document.createElement("div")
  const root = createRoot(host)
  const revision = editor.getRevision()

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))

    expect(host.textContent).toBe("Einleitung")
    expect(host.querySelector("footer, button")).toBeNull()
    expect(editor.getRevision()).toBe(revision)
    expect(editor.snapshot()).toEqual({
      content: { ...content, policy: { type: "practice", retries: "unlimited" } },
      answers: {},
      feedbacks: {},
      attempts: {},
    })
  } finally {
    root.unmount()
    editor.dispose()
  }
})

test.each([{ type: "practice", retries: 1 }, { type: "submission" }] satisfies SnapshotOf<
  typeof Worksheet
>["policy"][])("round-trips the $type policy, mixed content and stable IDs", (policy) => {
  const exercise = MultipleChoice.createSnapshot({
    task: MultipleChoice.fields.task.defaultValue(),
    options: [{ id: "correct-option", text: "Richtig", correct: true }],
  })
  const content = Worksheet.createSnapshot({ policy, items: [introduction, exercise] })
  const editor = new Editor({ schema: Worksheet, initialContent: content })

  try {
    expect(editor.snapshot().content).toEqual(content)
  } finally {
    editor.dispose()
  }
})
