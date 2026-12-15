import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleElement } from "./SingleElement.tsx"

const schemas = {
  schema: SingleElement,
  answersSchema: record(MultipleChoice.answer),
  feedbacksSchema: record(MultipleChoice.feedback),
}
const exercise = MultipleChoice.createSnapshot({
  task: MultipleChoice.fields.task.defaultValue(),
  options: [{ id: "correct-option", text: "Richtig", correct: true }],
})
const practice = SingleElement.createSnapshot({
  policy: { type: "practice", retries: 1 },
  element: exercise,
})

useTestDom()

test("single text preserves content and IDs and reads without learner writes", () => {
  const element = RichTextBlock.createSnapshot({
    content: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Einleitung" }] }],
    },
  })
  const content = { ...SingleElement.defaultValue(), element }
  const editor = new Editor({
    schema: SingleElement,
    initialContent: content,
    mode: EditorMode.Answering,
  })
  const revision = editor.getRevision()
  using page = mount(editor)

  expect(page.host.querySelector(`[data-id="${element.id}"]`)?.textContent).toBe("Einleitung")
  expect(page.host.querySelector("footer, button")).toBeNull()
  expect(editor.getRevision()).toBe(revision)
  expect(editor.snapshot()).toEqual({
    content: { ...content, policy: { type: "practice", retries: "unlimited" } },
    answers: {},
    feedbacks: {},
    attempts: {},
  })
})

test("single exercise retains its answer and final feedback on reload after exhaustion", () => {
  const editor = new Editor({
    ...schemas,
    mode: EditorMode.Answering,
    initialSnapshot: { content: practice, answers: {}, feedbacks: {}, attempts: {} },
  })
  using page = mount(editor)
  const input = page.control<HTMLInputElement>("input[type=checkbox]")
  const action = () => page.control<HTMLButtonElement>("footer button")

  expect(action().disabled).toBe(true)
  flushSync(() => input.click())
  flushSync(() => action().click())
  expect(action().textContent).toBe("Weiter bearbeiten")
  expect(input.disabled).toBe(true)
  expect(page.host.textContent).toContain("Genau richtig!")

  flushSync(() => action().click())
  expect(input.checked).toBe(true)
  expect(input.disabled).toBe(false)
  expect(page.host.textContent).not.toContain("Genau richtig!")

  flushSync(() => action().click())
  expect(page.host.querySelector("footer button")).toBeNull()
  expect(page.host.textContent).toContain("Keine weiteren Überprüfungen möglich.")
  const saved = editor.snapshot()
  expect(saved).toEqual({
    content: practice,
    answers: { [exercise.id]: { type: "multiple-choice", selected: ["correct-option"] } },
    feedbacks: {},
    attempts: { [exercise.id]: 2 },
  })

  const reopened = new Editor({ ...schemas, mode: EditorMode.Answering, initialSnapshot: saved })
  using reload = mount(reopened)
  expect(reload.host.querySelector("input:checked:disabled")).not.toBeNull()
  expect(reload.host.textContent).toContain("Genau richtig!")
  expect(reload.host.textContent).toContain("Keine weiteren Überprüfungen möglich.")
  expect(reopened.snapshot()).toEqual(saved)
})

test("preview checks and reset leave real learner records and subscribers untouched", () => {
  const editor = new Editor({
    ...schemas,
    initialSnapshot: {
      content: practice,
      answers: { [exercise.id]: { type: "multiple-choice", selected: ["correct-option"] } },
      feedbacks: {
        [exercise.id]: {
          type: "multiple-choice",
          comment: RichTextBlock.fields.content.defaultValue(),
        },
      },
      attempts: { [exercise.id]: 2 },
    },
  })
  using page = mount(editor)
  const real = editor.snapshot()
  let changes = 0
  editor.subscribe(() => changes++)
  const preview = '[aria-label="Lernvorschau"]'
  const input = () => page.control<HTMLInputElement>(`${preview} input[type=checkbox]`)
  const action = () => page.control<HTMLButtonElement>(`${preview} footer button`)

  expect(input().checked).toBe(false)
  expect(input().disabled).toBe(false)
  flushSync(() => input().click())
  flushSync(() => action().click())
  expect(action().textContent).toBe("Weiter bearbeiten")

  const reset = page.control<HTMLButtonElement>('button[aria-label="Vorschau zurücksetzen"]')
  flushSync(() => reset.click())
  expect(action().textContent).toBe("Überprüfen")
  expect(action().disabled).toBe(true)
  expect(input().checked).toBe(false)
  expect(input().disabled).toBe(false)
  flushSync(() => input().click())
  flushSync(() => action().click())
  expect(action().textContent).toBe("Weiter bearbeiten")

  expect(changes).toBe(0)
  expect(editor.snapshot()).toEqual(real)

  const policy = { type: "practice", retries: 3 } as const
  flushSync(() => editor.content.policy.set(policy))
  expect(action().textContent).toBe("Überprüfen")
  expect(action().disabled).toBe(true)
  expect(input().checked).toBe(false)
  expect(changes).toBe(1)
  expect(editor.snapshot()).toEqual({ ...real, content: { ...practice, policy } })
})

function mount(editor: Editor) {
  const host = document.createElement("div")
  const root = createRoot(host)
  flushSync(() => root.render(<SerloEditor editor={editor} />))
  return {
    host,
    control<T extends HTMLElement>(selector: string) {
      const control = host.querySelector<T>(selector)
      if (!control) throw new Error(`Missing ${selector}`)
      return control
    },
    [Symbol.dispose]() {
      root.unmount()
      editor.dispose()
    },
  }
}
