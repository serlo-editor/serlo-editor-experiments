import { describe, expect, test } from "bun:test"

import { inspectExercise } from "@editor/test-utils/inspect-exercise"

import { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"

const zones = [
  {
    id: "one",
    title: "First",
    x: 0,
    y: 0,
    width: 40,
    height: 40,
    answers: [
      { id: "a", text: " Rot " },
      { id: "b", text: "rot" },
      { id: "c", text: "Blau" },
      { id: "d", text: " " },
    ],
  },
  {
    id: "two",
    title: "Second",
    x: 50,
    y: 0,
    width: 40,
    height: 40,
    answers: [{ id: "e", text: "Grün" }],
  },
]
const distractors = [
  { id: "red-a", text: "ROT" },
  { id: "red-b", text: " rot " },
  { id: "blue", text: "Blau" },
  { id: "green", text: "grün" },
  { id: "extra", text: "Gelb" },
]

describe("image zone grading", () => {
  test("requires exact normalized multisets in every zone", () => {
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones, distractors },
        answer: {
          placements: {
            "distractor:red-a": "one",
            "distractor:red-b": "one",
            "distractor:blue": "one",
            "distractor:green": "two",
          },
        },
      }),
    ).toEqual({
      kind: "evaluated",
      result: {
        correct: true,
        results: new Map([
          ["one", "Richtig"],
          ["two", "Richtig"],
        ]),
      },
    })
  })

  test("rejects missing duplicates and extra chips", () => {
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones, distractors },
        answer: {
          placements: {
            "distractor:red-a": "one",
            "distractor:blue": "one",
            "distractor:green": "two",
          },
        },
      }),
    ).toEqual({
      kind: "evaluated",
      result: {
        correct: false,
        results: new Map([
          ["one", "Falsch"],
          ["two", "Richtig"],
        ]),
      },
    })
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones, distractors },
        answer: {
          placements: {
            "distractor:red-a": "one",
            "distractor:red-b": "one",
            "distractor:blue": "one",
            "distractor:green": "two",
            "distractor:extra": "one",
          },
        },
      }),
    ).toEqual({
      kind: "evaluated",
      result: {
        correct: false,
        results: new Map([
          ["one", "Falsch"],
          ["two", "Richtig"],
        ]),
      },
    })
  })

  test("ignores deleted chips and zones while grading", () => {
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones, distractors },
        answer: {
          placements: { ghost: "one", "distractor:blue": "deleted", "distractor:green": "two" },
        },
      }),
    ).toEqual({
      kind: "evaluated",
      result: {
        correct: false,
        results: new Map([
          ["one", "Fehlt"],
          ["two", "Richtig"],
        ]),
      },
    })
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones, distractors },
        answer: { placements: { ghost: "one", "distractor:blue": "deleted" } },
      }),
    ).toEqual({ kind: "noAnswer" })
  })

  test("does not accept an empty solution", () => {
    const empty = {
      id: "empty",
      title: "",
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      answers: [{ id: "empty-answer", text: " " }],
    }
    expect(
      inspectExercise(ImageDragAndDrop, {
        unit: { zones: [empty], distractors },
        answer: { placements: { "distractor:red-a": "empty" } },
      }),
    ).toEqual({
      kind: "evaluated",
      result: { correct: false, results: new Map([["empty", "Falsch"]]) },
    })
  })
})
