import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"

import { SingleChoice } from "./SingleChoice.tsx"

const four = { id: "four", text: "4", correct: false }
const five = { id: "five", text: "5", correct: true }
const draft = { id: "draft", text: "  ", correct: true }
const options = [four, five, draft]

test.each([
  { selected: "five", correct: true },
  { selected: "four", correct: false },
])("grades only against the visible solution: $selected", ({ selected, correct }) => {
  const response = inspect(options, selected)
  expect(response.hasAnswer ? response.evaluate?.().correct : undefined).toBe(correct)
})

test.each(["", "draft", "deleted"])(
  "does not accept an empty or invisible selection: %s",
  (selected) => {
    expect(inspect(options, selected)).toEqual({ hasAnswer: false })
  },
)

test.each([
  { scenario: "no visible solution", options: [four, draft] },
  { scenario: "two visible solutions", options: [{ ...four, correct: true }, five] },
])("does not grade with $scenario", ({ options }) => {
  expect(inspect(options, "four")).toEqual({ hasAnswer: true })
})

function inspect(options: readonly (typeof four)[], selected: string) {
  const content = SingleChoice.createSnapshot({
    task: SingleChoice.fields.task.defaultValue(),
    options,
  })
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: SingleChoice,
    answersSchema: record(SingleChoice.answer),
    feedbacksSchema: record(SingleChoice.feedback),
    initialSnapshot: {
      content,
      answers: { [content.id]: { type: "single-choice", selected } },
      feedbacks: {},
      attempts: {},
    },
  })
  try {
    return SingleChoice.inspect(editor.content, editor)
  } finally {
    editor.dispose()
  }
}
