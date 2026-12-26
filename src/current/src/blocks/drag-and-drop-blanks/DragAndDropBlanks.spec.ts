import { expect, test } from "bun:test"

import { inspectExercise } from "@editor/test-utils/inspect-exercise"

import { DragAndDropBlanks, placeChip } from "./DragAndDropBlanks.tsx"
import { duplicateLabels } from "./story-fixture.ts"

const gaps = [
  { id: "first", solution: "Hund" },
  { id: "second", solution: "Hund" },
]
const chips = [
  { id: "gap:first", text: "Hund" },
  { id: "gap:second", text: "Hund" },
  { id: "distractor:distractor-one", text: "Katze" },
  { id: "distractor:distractor-duplicate", text: "Hund" },
]

test("duplicate labels have independent chip identities and either matching text grades correctly", () => {
  expect(
    inspectExercise(DragAndDropBlanks, {
      unit: duplicateLabels,
      answer: { placements: { first: "distractor:distractor-duplicate", second: "gap:first" } },
    }),
  ).toEqual({
    kind: "evaluated",
    result: {
      correct: true,
      results: new Map([
        ["first", "Richtig"],
        ["second", "Richtig"],
      ]),
    },
  })
})

test("stale IDs cannot make a response eligible, and missing gaps fail checking", () => {
  expect(
    inspectExercise(DragAndDropBlanks, {
      unit: duplicateLabels,
      answer: { placements: { removed: "gap:first", first: "old-chip" } },
    }),
  ).toEqual({ kind: "noAnswer" })
  expect(
    inspectExercise(DragAndDropBlanks, {
      unit: duplicateLabels,
      answer: { placements: { first: "distractor:distractor-one", second: "removed" } },
    }),
  ).toEqual({
    kind: "evaluated",
    result: {
      correct: false,
      results: new Map([
        ["first", "Falsch"],
        ["second", "Fehlt"],
      ]),
    },
  })
})

test("placing a chip transfers it between gaps; empty selection returns it to the pool", () => {
  const first = placeChip(gaps, chips, {}, "first", "gap:first")
  const moved = placeChip(gaps, chips, first, "second", "gap:first")
  expect(moved).toEqual({ second: "gap:first" })
  expect(placeChip(gaps, chips, moved, "second", "")).toEqual({})
})
