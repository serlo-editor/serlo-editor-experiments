import { expect, test } from "bun:test"

import { Editor } from "@editor/editor"
import {
  array,
  block,
  boolean,
  discriminatedUnion,
  exercise,
  record,
  string,
  type SnapshotOf,
} from "@editor/schema"

import { canCheckPractice, checkPractice } from "./interaction.ts"

const evaluationError = new Error("Evaluator failed")
const question = exercise({
  unit: { type: "question", fields: { fails: boolean() } },
  answer: { fields: { response: string() } },
  feedback: { fields: {} },
  hasAnswer: (_unit, answer) => answer.response.trim() !== "",
  prepareEvaluation: (unit, answer) => {
    if (answer.response.length !== 2) return undefined
    return () => {
      if (unit.fails) throw evaluationError
      return answer.response === "42"
    }
  },
  render: () => null,
})
const openResponse = exercise({
  unit: { type: "open-response", fields: {} },
  answer: { fields: { response: string() } },
  feedback: { fields: {} },
  hasAnswer: (_unit, answer) => answer.response.trim() !== "",
  render: () => null,
})
const text = block({ type: "text", fields: {}, render: () => null })
const itemsSchema = array(discriminatedUnion([question, openResponse, text]))
const answersSchema = record(discriminatedUnion([question.answer, openResponse.answer]))
const feedbacksSchema = record(discriminatedUnion([question.feedback, openResponse.feedback]))

test("checks only eligible exercises, batches counts by ID and exhausts zero retries after one check", () => {
  const { items, editor } = fixture(
    [
      task("missing"),
      task("unanswered"),
      task("incomplete"),
      { id: "open", type: "open-response" },
      task("exhausted", true),
      { id: "text", type: "text" },
      task("correct"),
      task("incorrect"),
    ],
    {
      unanswered: answer("  "),
      incomplete: answer("4"),
      open: { type: "open-response", response: "My explanation" },
      exhausted: answer("42"),
      correct: answer("42"),
      incorrect: answer("41"),
      orphan: answer("42"),
    },
    { exhausted: 1 },
  )
  const check = { items, editor, retries: 0 }
  const before = editor.snapshot()
  const observed: (typeof before)[] = []
  editor.subscribe(() => observed.push(editor.snapshot()))

  expect(canCheckPractice(check)).toBe(true)
  expect(checkPractice(check)).toBe(true)
  expect(canCheckPractice(check)).toBe(false)
  expect(checkPractice(check)).toBe(false)

  const after = { ...before, attempts: { exhausted: 1, correct: 1, incorrect: 1 } }
  expect(editor.snapshot()).toEqual(after)
  expect(observed).toEqual([after])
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
    [task("first"), task("second", true)],
    { first: answer("42"), second: answer("41") },
    { first: 1 },
  )
  const check = { items, editor, retries: "unlimited" } as const
  const before = editor.snapshot()

  expect(canCheckPractice(check)).toBe(true)
  expect(() => checkPractice(check)).toThrow(evaluationError)
  expect(editor.snapshot()).toEqual(before)
  editor.dispose()
})

test("consumes no attempts if a next count exceeds the supported range", () => {
  const { items, editor } = fixture(
    [task("first"), task("second")],
    { first: answer("42"), second: answer("41") },
    { second: Number.MAX_SAFE_INTEGER },
  )
  const check = { items, editor, retries: "unlimited" } as const

  expect(() => checkPractice(check)).toThrow(RangeError)
  expect(editor.attempts.snapshot()).toEqual({ second: Number.MAX_SAFE_INTEGER })
  editor.dispose()
})

function fixture(
  content: SnapshotOf<typeof itemsSchema>,
  answers: SnapshotOf<typeof answersSchema>,
  attempts: Record<string, number>,
) {
  const editor = new Editor({
    schema: itemsSchema,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers, feedbacks: {}, attempts },
  })
  return { items: editor.content.children(), editor }
}

function task(id: string, fails = false): SnapshotOf<typeof question> {
  return { id, type: "question", fails }
}

function answer(response: string): SnapshotOf<typeof question.answer> {
  return { type: "question", response }
}
