import { expect, test } from "bun:test"

import { inspectExercise } from "@editor/test-utils/inspect-exercise"
import { loadExpressionEvaluator } from "@editor/utils/math-expression"

import { TextInput } from "./TextInput.tsx"

const answers = ["San José", "San Jose"]

test.each([
  { label: "normalizes case and spaces", answers, value: "  SAN   JOSÉ  ", correct: true },
  {
    label: "normalizes tabs and matches the second key",
    answers,
    value: "san\t jose",
    correct: true,
  },
  {
    label: "grades a nonmatching response as incorrect",
    answers,
    value: "San Juan",
    correct: false,
  },
  { label: "does not grade a blank response", answers, value: " \n ", correct: undefined },
  { label: "does not grade a missing response", answers, value: undefined, correct: undefined },
  {
    label: "does not grade when all keys are blank",
    answers: ["", " \t "],
    value: "San José",
    correct: undefined,
  },
  {
    label: "ignores blank draft keys when a valid key matches",
    answers: ["", "San José"],
    value: "San José",
    correct: true,
  },
])("$label", ({ answers, value, correct }) => {
  const result = inspectExercise(TextInput, {
    unit: { answers },
    ...(value === undefined ? {} : { answer: { value } }),
  })

  expect(result).toEqual(
    correct === undefined ? { kind: "noAnswer" } : { kind: "evaluated", result: { correct } },
  )
})

test.each([
  { answer: "1", value: "1.0", comparison: "number", correct: true },
  { answer: "0,5", value: "1/2", comparison: "number", correct: true },
  { answer: "0", value: "0,0", comparison: "number", correct: true },
  { answer: "1", value: "2", comparison: "number", correct: false },
  { answer: "1", value: "1.0", comparison: "text", correct: false },
  { answer: "1", value: "1", comparison: "text", correct: true },
])("$value for $answer, compared as $comparison", ({ answer, value, comparison, correct }) => {
  expect(
    inspectExercise(TextInput, { unit: { answers: [answer], comparison }, answer: { value } }),
  ).toEqual({ kind: "evaluated", result: { correct } })
})

test("compares expressions with functions", async () => {
  const scenario = {
    unit: { answers: ["2"], comparison: "expression" },
    answer: { value: "sqrt(4)" },
  }
  await loadExpressionEvaluator()
  expect(inspectExercise(TextInput, scenario)).toEqual({
    kind: "evaluated",
    result: { correct: true },
  })
})
