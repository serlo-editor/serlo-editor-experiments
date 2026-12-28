import { expect, test } from "bun:test"

import { inlineText } from "@editor/test-utils/inline-text"
import { inspectExercise } from "@editor/test-utils/inspect-exercise"

import { SingleChoice } from "./SingleChoice.tsx"

const four = { id: "four", text: inlineText("4"), correct: false }
const five = { id: "five", text: inlineText("5"), correct: true }
const draft = { id: "draft", text: inlineText("  "), correct: true }
const options = [four, five, draft]

test.each([
  { selected: "five", correct: true },
  { selected: "four", correct: false },
])("grades only against the visible solution: $selected", ({ selected, correct }) => {
  expect(inspectExercise(SingleChoice, { unit: { options }, answer: { selected } })).toEqual({
    kind: "evaluated",
    result: { correct, incorrectSelections: new Set(correct ? [] : [selected]) },
  })
})

test.each(["", "draft", "deleted"])(
  "does not accept an empty or invisible selection: %s",
  (selected) => {
    expect(inspectExercise(SingleChoice, { unit: { options }, answer: { selected } })).toEqual({
      kind: "noAnswer",
    })
  },
)

test("grades an option that consists only of a formula", () => {
  const formula = {
    id: "formula",
    text: {
      type: "doc",
      content: [{ type: "inlineBlock", content: [{ type: "math", attrs: { latex: "x^2" } }] }],
    },
    correct: true,
  }
  expect(
    inspectExercise(SingleChoice, {
      unit: { options: [four, formula] },
      answer: { selected: "formula" },
    }),
  ).toMatchObject({ kind: "evaluated", result: { correct: true } })
})

test.each([
  { scenario: "no visible solution", options: [four, draft] },
  { scenario: "two visible solutions", options: [{ ...four, correct: true }, five] },
])("does not grade with $scenario", ({ options }) => {
  expect(
    inspectExercise(SingleChoice, { unit: { options }, answer: { selected: "four" } }),
  ).toEqual({ kind: "answeredWithoutEvaluation" })
})
