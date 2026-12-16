import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"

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
  expect(inspect({ first: "distractor:distractor-duplicate", second: "gap:first" })).toEqual({
    hasAnswer: true,
    evaluation: {
      correct: true,
      results: new Map([
        ["first", "Richtig"],
        ["second", "Richtig"],
      ]),
    },
  })
})

test("stale IDs cannot make a response eligible, and missing gaps fail checking", () => {
  expect(inspect({ removed: "gap:first", first: "old-chip" })).toEqual({ hasAnswer: false })
  expect(inspect({ first: "distractor:distractor-one", second: "removed" })).toEqual({
    hasAnswer: true,
    evaluation: {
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
  expect(placeChip(gaps, chips, moved, "first", "foreign-chip")).toEqual(moved)
  expect(placeChip(gaps, chips, moved, "foreign-gap", "gap:second")).toEqual(moved)
})

function inspect(placements: Readonly<Record<string, string>>) {
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: DragAndDropBlanks,
    answersSchema: record(DragAndDropBlanks.answer),
    feedbacksSchema: record(DragAndDropBlanks.feedback),
    initialSnapshot: {
      content: duplicateLabels,
      answers: { [duplicateLabels.id]: { type: "drag-and-drop-blanks", placements } },
      feedbacks: {},
      attempts: {},
    },
  })
  try {
    const response = DragAndDropBlanks.inspect(editor.content, editor)
    return response.hasAnswer
      ? { hasAnswer: true, evaluation: response.evaluate?.() }
      : { hasAnswer: false }
  } finally {
    editor.dispose()
  }
}
