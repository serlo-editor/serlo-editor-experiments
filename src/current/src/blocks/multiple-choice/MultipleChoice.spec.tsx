import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
import { inspectExercise } from "@editor/test-utils/inspect-exercise"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { MultipleChoice } from "./MultipleChoice.tsx"

const content = MultipleChoice.createSnapshot({
  task: MultipleChoice.fields.task.defaultValue(),
  options: [
    { id: "red", text: inlineText("Rot"), correct: true },
    { id: "green", text: inlineText("Grün"), correct: false },
    { id: "blue", text: inlineText("Blau"), correct: true },
    { id: "draft", text: inlineText("  "), correct: true },
  ],
})
const answersSchema = record(MultipleChoice.answer)
const feedbacksSchema = record(MultipleChoice.feedback)

useTestDom()

test("checkbox input saves selected IDs and the answer time, including when the last selection is cleared", () => {
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: MultipleChoice,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
  })
  const host = document.createElement("div")
  const root = createRoot(host)

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))

    expect([...host.querySelectorAll("fieldset label")].map((label) => label.textContent)).toEqual([
      "Rot",
      "Grün",
      "Blau",
    ])
    const checkbox = host.querySelector<HTMLInputElement>("input[type=checkbox]")
    if (!checkbox) throw new Error("Missing checkbox")
    flushSync(() => checkbox.click())
    expect(editor.snapshot().answers).toEqual({
      [content.id]: { type: "multiple-choice", selected: ["red"] },
    })
    expect(editor.snapshot().answeredAt).toEqual({ [content.id]: expect.any(Number) })
    flushSync(() => checkbox.click())
    expect(editor.snapshot().answers).toEqual({
      [content.id]: { type: "multiple-choice", selected: [] },
    })
    expect(editor.snapshot().answeredAt).toEqual({})
  } finally {
    root.unmount()
    editor.dispose()
  }
})

test.each([
  {
    selected: ["blue", "red"],
    result: {
      kind: "evaluated",
      result: { correct: true, incorrectSelections: new Set<string>() },
    },
  },
  {
    selected: ["red"],
    result: {
      kind: "evaluated",
      result: { correct: false, incorrectSelections: new Set<string>() },
    },
  },
  {
    selected: ["red", "blue", "green"],
    result: {
      kind: "evaluated",
      result: { correct: false, incorrectSelections: new Set(["green"]) },
    },
  },
  { selected: ["draft", "deleted"], result: { kind: "noAnswer" } },
])("evaluates the set of visible option IDs: $selected", ({ selected, result }) => {
  expect(inspectExercise(MultipleChoice, { unit: content, answer: { selected } })).toEqual(result)
})

test("checking an incorrect selection reveals feedback without changing the saved response", () => {
  const answers = {
    [content.id]: { type: "multiple-choice", selected: ["green"] },
  } satisfies SnapshotOf<typeof answersSchema>
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: SingleElement,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: {
      content: SingleElement.createSnapshot({
        policy: { type: "practice", retries: 0 },
        element: content,
      }),
      answers,
      feedbacks: {},
      attempts: {},
    },
  })
  const host = document.createElement("div")
  const root = createRoot(host)

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))
    expect(host.textContent).not.toContain("Falsch")

    const check = host.querySelector<HTMLButtonElement>("footer button")
    if (!check) throw new Error("Missing check button")
    flushSync(() => check.click())

    expect(host.textContent).toContain("Falsch")
    expect(host.textContent).toContain("🐸 Das stimmt leider noch nicht ganz.")
    expect(editor.snapshot().answers).toEqual(answers)
  } finally {
    root.unmount()
    editor.dispose()
  }
})
