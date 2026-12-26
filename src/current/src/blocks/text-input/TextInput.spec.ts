import { expect, test } from "bun:test"

import { inspectExercise } from "@editor/test-utils/inspect-exercise"

import { TextInput } from "./TextInput.tsx"

const answers = ["San José", "San Jose"]

test.each(["  SAN   JOSÉ  ", "san\t jose"])("accepts normalized variant %s", (value) => {
  expect(inspectExercise(TextInput, { unit: { answers }, answer: { value } })).toEqual({
    kind: "evaluated",
    result: { correct: true },
  })
})

test("evaluates an incorrect answer", () => {
  expect(inspectExercise(TextInput, { unit: { answers }, answer: { value: "San Juan" } })).toEqual({
    kind: "evaluated",
    result: { correct: false },
  })
})

test("blank or missing answers and blank keys are not answerable", () => {
  expect(inspectExercise(TextInput, { unit: { answers }, answer: { value: " \n " } })).toEqual({
    kind: "noAnswer",
  })
  expect(
    inspectExercise(TextInput, { unit: { answers: ["", " \t "] }, answer: { value: "San José" } }),
  ).toEqual({ kind: "noAnswer" })
  expect(inspectExercise(TextInput, { unit: { answers } })).toEqual({ kind: "noAnswer" })
})

test("ignores blank draft keys when a valid key matches", () => {
  expect(
    inspectExercise(TextInput, {
      unit: { answers: ["", "San José"] },
      answer: { value: "San José" },
    }),
  ).toEqual({ kind: "evaluated", result: { correct: true } })
})
