import { expect, spyOn, test } from "bun:test"

import { Editor } from "@editor/editor"
import { array, type SnapshotOf } from "@editor/schema"
import { inlineText } from "@editor/test-utils/inline-text"

import { FreeText } from "../free-text/FreeText.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"
import { arrangementElement } from "./element.ts"
import { exerciseBlockSchema } from "./exercises.ts"
import { canCheckPractice, checkPractice } from "./interaction.ts"
import { arrangementAnswers, arrangementFeedbacks } from "./responses.ts"

const itemsSchema = array(arrangementElement)

test("checks only eligible exercises and exhausts zero retries after one check", () => {
  const { items, editor } = fixture(
    [
      task("missing"),
      task("unanswered"),
      {
        ...SingleChoice.defaultValue(),
        id: "no-solution",
        options: [{ id: "four", text: inlineText("4"), correct: false, feedback: "" }],
      },
      { ...FreeText.defaultValue(), id: "open", minLength: 0 },
      task("exhausted"),
      RichTextBlock.defaultValue(),
      task("correct"),
      task("incorrect"),
    ],
    {
      unanswered: answer("  "),
      "no-solution": { type: "single-choice", selected: "four" },
      open: { type: "free-text", value: "My explanation", submitted: true },
      exhausted: answer("42"),
      correct: answer("42"),
      incorrect: answer("41"),
    },
    { exhausted: 1 },
  )
  const check = { items, editor, retries: 0 }
  const before = editor.snapshot()

  expect(canCheckPractice(check)).toBe(true)
  expect(checkPractice(check)).toBe(true)
  expect(canCheckPractice(check)).toBe(false)
  expect(checkPractice(check)).toBe(false)

  const after = { ...before, attempts: { exhausted: 1, correct: 1, incorrect: 1 } }
  expect(editor.snapshot()).toEqual(after)
  editor.dispose()
})

test.each([
  { retries: 1, thirdCheck: false, finalCount: 2 },
  { retries: "unlimited", thirdCheck: true, finalCount: 3 },
] as const)(
  "counts a correct unchanged response with $retries retries",
  ({ retries, thirdCheck, finalCount }) => {
    const { items, editor } = fixture([task("correct")], { correct: answer("42") }, { correct: 1 })
    const check = { items, editor, retries }

    expect(checkPractice(check)).toBe(true)
    expect(editor.attempts.snapshot()).toEqual({ correct: 2 })
    expect(checkPractice(check)).toBe(thirdCheck)
    expect(editor.attempts.snapshot()).toEqual({ correct: finalCount })
    editor.dispose()
  },
)

test("consumes no attempts when the second eligible evaluator throws", () => {
  const { items, editor } = fixture(
    [task("first"), task("second")],
    { first: answer("42"), second: answer("41") },
    { first: 1 },
  )
  const before = editor.snapshot()

  const evaluationError = new Error("Evaluator failed")
  const inspect = TextInput.inspect
  const mock = spyOn(TextInput, "inspect").mockImplementation((item, context) => {
    if (item.id !== "second") return inspect(item, context)
    return {
      kind: "evaluable",
      evaluate: () => {
        throw evaluationError
      },
    }
  })

  try {
    expect(() => checkPractice({ items, editor, retries: "unlimited" })).toThrow(evaluationError)
    expect(editor.snapshot()).toEqual(before)
  } finally {
    mock.mockRestore()
    editor.dispose()
  }
})

test("consumes no attempts if a next count exceeds the supported range", () => {
  const { items, editor } = fixture(
    [task("first"), task("second")],
    { first: answer("42"), second: answer("41") },
    { second: Number.MAX_SAFE_INTEGER },
  )
  const check = { items, editor, retries: "unlimited" } as const
  const before = editor.snapshot()

  expect(() => checkPractice(check)).toThrow(RangeError)
  expect(editor.snapshot()).toEqual(before)
  editor.dispose()
})

function fixture(
  content: SnapshotOf<typeof itemsSchema>,
  answers: SnapshotOf<typeof arrangementAnswers>,
  attempts: Record<string, number>,
) {
  const editor = new Editor({
    schema: itemsSchema,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    initialSnapshot: { content, answers, feedbacks: {}, attempts },
  })
  return { items: editor.content.children().filter(exerciseBlockSchema.is), editor }
}

function task(id: string): SnapshotOf<typeof TextInput> {
  return { ...TextInput.defaultValue(), id, answers: [{ text: "42", feedback: "" }] }
}

function answer(value: string): SnapshotOf<typeof TextInput.answer> {
  return { type: "text-input", value }
}
