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

test("accepts further correct answers of a gap", () => {
  const unit = {
    ...geography,
    content: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "San José",
              marks: [{ type: "gap", attrs: { id: "city", alternatives: ["", "Chepe"] } }],
            },
          ],
        },
      ],
    },
  }
  const check = (city: string) =>
    inspectExercise(FillInTheBlank, { unit, answer: { values: { city } } })

  expect(check(" chepe ")).toMatchObject({ result: { correct: true } })
  expect(check("San José")).toMatchObject({ result: { correct: true } })
  expect(check("Limón")).toMatchObject({ result: { correct: false } })
})

test("accepts calculations with the same value unless the gap forbids it", () => {
  const check = (attrs: { acceptsSameValue?: boolean }, value: string) =>
    inspectExercise(FillInTheBlank, {
      unit: {
        ...geography,
        content: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: "0,5",
                  marks: [{ type: "gap", attrs: { id: "half", ...attrs } }],
                },
              ],
            },
          ],
        },
      },
      answer: { values: { half: value } },
    })

  expect(check({}, "1/2")).toMatchObject({ result: { correct: true } })
  expect(check({}, "1/3")).toMatchObject({ result: { correct: false } })
  expect(check({ acceptsSameValue: false }, "1/2")).toMatchObject({ result: { correct: false } })
})

test("ignores removed gaps and whitespace-only answers when deciding whether to check", () => {
  expect(
    inspectExercise(FillInTheBlank, {
      unit: geography,
      answer: { values: { removed: "Antwort", city: " \t " } },
    }),
  ).toEqual({ kind: "noAnswer" })
})
