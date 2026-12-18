import { describe, expect, test } from "bun:test"

import { evaluateImagePlacements } from "./ImageDragAndDrop.tsx"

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
const chips = [
  { id: "red-a", text: "ROT" },
  { id: "red-b", text: " rot " },
  { id: "blue", text: "Blau" },
  { id: "green", text: "grün" },
  { id: "extra", text: "Gelb" },
]

describe("image zone grading", () => {
  test("requires exact normalized multisets in every zone", () => {
    const result = evaluateImagePlacements(zones, chips, {
      "red-a": "one",
      "red-b": "one",
      blue: "one",
      green: "two",
    })
    expect(result.correct).toBe(true)
    expect([...result.results.values()]).toEqual(["Richtig", "Richtig"])
  })
  test("rejects missing duplicates and extra chips", () => {
    expect(
      evaluateImagePlacements(zones, chips, {
        "red-a": "one",
        blue: "one",
        green: "two",
      }).results.get("one"),
    ).toBe("Falsch")
    expect(
      evaluateImagePlacements(zones, chips, {
        "red-a": "one",
        "red-b": "one",
        blue: "one",
        green: "two",
        extra: "one",
      }).correct,
    ).toBe(false)
  })
  test("ignores deleted chips and zones while grading; rejects an empty solution", () => {
    expect(
      evaluateImagePlacements(zones, chips, { ghost: "one", blue: "deleted", green: "two" })
        .results,
    ).toEqual(
      new Map([
        ["one", "Fehlt"],
        ["two", "Richtig"],
      ]),
    )
    expect(
      evaluateImagePlacements(
        [
          {
            id: "empty",
            title: "",
            x: 0,
            y: 0,
            width: 40,
            height: 40,
            answers: [{ id: "empty-answer", text: " " }],
          },
        ],
        chips,
        {},
      ).correct,
    ).toBe(false)
  })
})
