import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleElement } from "../single-element/SingleElement.tsx"
import { Worksheet } from "../worksheet/Worksheet.tsx"
import { FreeText, canSubmitFreeText, remainingCharacters } from "./FreeText.tsx"

useTestDom()

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: 0 },
  element: FreeText.createSnapshot({ task: FreeText.fields.task.defaultValue(), minLength: 4 }),
})
const schemas = {
  schema: SingleElement,
  answersSchema: record(FreeText.answer),
  feedbacksSchema: record(FreeText.feedback),
}

function mount(editor: Editor) {
  const host = document.createElement("div")
  const root = createRoot(host)
  flushSync(() => root.render(<SerloEditor editor={editor} />))
  return {
    host,
    [Symbol.dispose]() {
      root.unmount()
      editor.dispose()
    },
  }
}

test("trimmed minimum rejects blank and short responses", () => {
  expect(canSubmitFreeText(" \n ", 0)).toBe(false)
  expect(canSubmitFreeText("  ab  ", 4)).toBe(false)
  expect(remainingCharacters("  ab  ", 4)).toBe(2)
  expect(canSubmitFreeText("  abcd  ", 4)).toBe(true)
  expect(remainingCharacters("  abcd  ", 4)).toBe(0)
})

test("negative minimum lengths are rejected when loading an exercise", () => {
  expect(
    () =>
      new Editor({
        ...schemas,
        initialSnapshot: {
          content: SingleElement.createSnapshot({
            policy: { type: "practice", retries: 0 },
            element: FreeText.createSnapshot({
              task: FreeText.fields.task.defaultValue(),
              minLength: -1,
            }),
          }),
          answers: {},
          feedbacks: {},
          attempts: {},
        },
      }),
  ).toThrow(TypeError)
})

test("draft is not submitted, and local receipt persists without an attempt or grading", () => {
  const editor = new Editor({
    ...schemas,
    initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
    mode: EditorMode.Answering,
  })
  using page = mount(editor)
  const id = content.element.id
  const button = () => page.host.querySelector<HTMLButtonElement>("section button")
  expect(button()).toBeNull()

  flushSync(() =>
    editor.answers.set(id, { type: "free-text", value: "  abcd  ", submitted: false }),
  )
  expect(button()).not.toBeNull()
  expect(page.host.textContent).not.toContain("Danke für deine Antwort!")

  flushSync(() => button()!.click())
  expect(editor.answers.get(id)?.snapshot()).toEqual({
    type: "free-text",
    value: "  abcd  ",
    submitted: true,
  })
  expect(editor.snapshot().attempts).toEqual({})
  expect(page.host.querySelector("textarea[readonly]")).not.toBeNull()
  expect(page.host.textContent).toContain("Danke für deine Antwort!")
  expect(page.host.textContent).not.toContain("Richtig")

  const reopened = new Editor({
    ...schemas,
    initialSnapshot: editor.snapshot(),
    mode: EditorMode.Answering,
  })
  using reload = mount(reopened)
  expect(reload.host.querySelector("textarea[readonly]")).not.toBeNull()
  expect(reload.host.textContent).toContain("Danke für deine Antwort!")
  expect(reopened.snapshot().attempts).toEqual({})

  flushSync(() => reopened.setMode(EditorMode.GivingFeedback))
  expect(reload.host.textContent).toContain("Rückmeldung schreiben")
  expect(reload.host.textContent).toMatch(/Von Schülerin .+ abgeschickt/)

  flushSync(() => reopened.setMode(EditorMode.ViewingFeedback))
  expect(reload.host.textContent).not.toContain("Danke für deine Antwort!")
  expect(reload.host.textContent).not.toContain("Danke für deine Antwort!")
})

test("mixed worksheet checks only automatic responses while submitted free text stays locked", () => {
  const essay = FreeText.createSnapshot({ task: FreeText.fields.task.defaultValue(), minLength: 4 })
  const choice = MultipleChoice.createSnapshot({
    task: MultipleChoice.fields.task.defaultValue(),
    options: [{ id: "yes", text: inlineText("Ja"), correct: true }],
  })
  const editor = new Editor({
    schema: Worksheet,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    mode: EditorMode.Answering,
    initialSnapshot: {
      content: Worksheet.createSnapshot({
        policy: { type: "practice", retries: 0 },
        items: [essay, choice],
      }),
      answers: {},
      feedbacks: {},
      attempts: {},
    },
  })
  using page = mount(editor)
  const check = page.host.querySelector<HTMLButtonElement>("footer button")!

  flushSync(() =>
    editor.answers.set(essay.id, { type: "free-text", value: "  Hallo  ", submitted: false }),
  )
  expect(check.disabled).toBe(true)
  const submit = page.host.querySelector<HTMLButtonElement>(`[data-id="${essay.id}"] button`)!
  flushSync(() => submit.click())
  expect(check.disabled).toBe(true)
  expect(editor.snapshot().attempts).toEqual({})

  flushSync(() => editor.answers.set(choice.id, { type: "multiple-choice", selected: ["yes"] }))
  expect(check.disabled).toBe(false)
  flushSync(() => check.click())
  expect(editor.snapshot().attempts).toEqual({ [choice.id]: 1 })
  expect(editor.answers.get(essay.id)?.snapshot()).toEqual({
    type: "free-text",
    value: "  Hallo  ",
    submitted: true,
  })
  expect(page.host.querySelector(`[data-id="${essay.id}"] textarea[readonly]`)).not.toBeNull()
})
