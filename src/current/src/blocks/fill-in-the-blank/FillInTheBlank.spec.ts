import { expect, test } from "bun:test"

import { inspectExercise } from "@editor/test-utils/inspect-exercise"

import { FillInTheBlank } from "./FillInTheBlank.tsx"
import { geography } from "./story-fixture.ts"

test("checks normalized answers by gap identity, including a mixed-format solution", () => {
  expect(
    inspectExercise(FillInTheBlank, {
      unit: geography,
      answer: { values: { city: "  sAn   JOSÉ ", removed: "extra", country: "COSTA\tRica" } },
    }),
  ).toEqual({
    kind: "evaluated",
    result: {
      correct: true,
      results: new Map([
        ["country", "Richtig"],
        ["city", "Richtig"],
      ]),
    },
  })
})

test("grades incorrect and incomplete gaps when one current gap has an answer", () => {
  expect(
    inspectExercise(FillInTheBlank, {
      unit: geography,
      answer: { values: { country: "Spanien", city: "  " } },
    }),
  ).toEqual({
    kind: "evaluated",
    result: {
      correct: false,
      results: new Map([
        ["country", "Falsch"],
        ["city", "Fehlt"],
      ]),
    },
  })
})

test("ignores removed gaps and whitespace-only answers when deciding whether to check", () => {
  expect(
    inspectExercise(FillInTheBlank, {
      unit: geography,
      answer: { values: { removed: "Antwort", city: " \t " } },
    }),
  ).toEqual({ kind: "noAnswer" })
})
