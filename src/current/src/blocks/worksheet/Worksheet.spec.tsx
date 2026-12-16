import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { Worksheet } from "./Worksheet.tsx"

const answersSchema = record(MultipleChoice.answer)
const feedbacksSchema = record(MultipleChoice.feedback)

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

test("review locks unanswered exercises too; continuing and reopening only lock exhausted responses", () => {
  const content = practiceContent(1)
  let page = renderPractice({ content, answers: {}, feedbacks: {}, attempts: {} })

  try {
    expect(page.action().textContent).toBe("Überprüfen")
    expect(page.action().disabled).toBe(true)
    flushSync(() => page.input("first").click())
    const { answers } = page.editor.snapshot()
    flushSync(() => page.action().click())

    expect(page.action().textContent).toBe("Weiter bearbeiten")
    expect(page.input("first").disabled).toBe(true)
    expect(page.input("second").disabled).toBe(true)
    expect(page.feedback("first")).toBe("🥳 Genau richtig!")
    expect(page.feedback("second")).toBe("")

    flushSync(() => page.action().click())
    expect(page.input("first").disabled).toBe(false)
    expect(page.input("second").disabled).toBe(false)
    expect(page.input("first").checked).toBe(true)
    expect(page.feedback("first")).toBe("")
    expect(page.editor.snapshot()).toEqual({
      content,
      answers,
      feedbacks: {},
      attempts: { first: 1 },
    })

    flushSync(() => page.input("second").click())
    flushSync(() => page.action().click())
    expect(page.feedback("second")).toBe("🥳 Genau richtig!")
    const saved = page.editor.snapshot()
    expect(saved.attempts).toEqual({ first: 2, second: 1 })

    flushSync(() => page.action().click())
    expect(page.input("first").disabled).toBe(true)
    expect(page.feedback("first")).toBe("🥳 Genau richtig!")
    expect(page.input("second").disabled).toBe(false)
    expect(page.feedback("second")).toBe("")
    flushSync(() => page.action().click())
    const finalReview = page.editor.snapshot()
    expect(finalReview.attempts).toEqual({ first: 2, second: 2 })
    expect(page.host.querySelector("footer button")).toBeNull()

    page.dispose()
    page = renderPractice(saved)
    expect(page.action().textContent).toBe("Überprüfen")
    expect(page.input("first").disabled).toBe(true)
    expect(page.input("second").disabled).toBe(false)
    expect(page.input("second").checked).toBe(true)
    expect(page.feedback("first")).toBe("🥳 Genau richtig!")
    expect(page.feedback("second")).toBe("")
    expect(page.editor.snapshot()).toEqual(saved)
  } finally {
    page.dispose()
  }
})

test("a failed check reports the error and keeps answers editable without consuming attempts", () => {
  const initialSnapshot = {
    content: practiceContent("unlimited"),
    answers: {},
    feedbacks: {},
    attempts: { second: Number.MAX_SAFE_INTEGER },
  }
  const page = renderPractice(initialSnapshot)

  try {
    flushSync(() => page.input("first").click())
    flushSync(() => page.input("second").click())
    const before = page.editor.snapshot()
    flushSync(() => page.action().click())

    expect(page.editor.snapshot()).toEqual(before)
    expect(page.action().textContent).toBe("Überprüfen")
    expect(page.input("first").disabled).toBe(false)
    expect(page.input("second").disabled).toBe(false)
    expect(page.feedback("first")).toBe("")
    expect(page.feedback("second")).toBe("")
    expect(page.host.querySelector('footer [role="status"]')?.textContent).toContain(
      "konnten nicht überprüft werden",
    )
  } finally {
    page.dispose()
  }
})

function practiceContent(retries: number | "unlimited") {
  const choice = MultipleChoice.createSnapshot({
    task: MultipleChoice.fields.task.defaultValue(),
    options: [{ id: "correct-option", text: "Richtig", correct: true }],
  })
  return Worksheet.createSnapshot({
    policy: { type: "practice", retries },
    items: [
      { ...choice, id: "first" },
      { ...choice, id: "second" },
    ],
  })
}

function renderPractice(initialSnapshot: {
  content: SnapshotOf<typeof Worksheet>
  answers: SnapshotOf<typeof answersSchema>
  feedbacks: SnapshotOf<typeof feedbacksSchema>
  attempts: Record<string, number>
}) {
  const editor = new Editor({
    schema: Worksheet,
    mode: EditorMode.Answering,
    answersSchema,
    feedbacksSchema,
    initialSnapshot,
  })
  const host = document.createElement("div")
  const root = createRoot(host)
  flushSync(() => root.render(<SerloEditor editor={editor} />))
  return {
    editor,
    host,
    action() {
      const button = host.querySelector<HTMLButtonElement>("footer button")
      if (!button) throw new Error("Missing worksheet action")
      return button
    },
    input(id: string) {
      const input = host.querySelector<HTMLInputElement>(`[data-id="${id}"] input[type=checkbox]`)
      if (!input) throw new Error(`Missing input for ${id}`)
      return input
    },
    feedback(id: string) {
      return host.querySelector(`[data-id="${id}"] [role=status]`)?.textContent
    },
    dispose() {
      root.unmount()
      editor.dispose()
    },
  }
}
