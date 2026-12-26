import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"

import { FillInTheBlank } from "./FillInTheBlank.tsx"
import { geography } from "./story-fixture.ts"

test("checks normalized answers by gap identity, including a mixed-format solution", () => {
  const result = evaluate({ city: "  sAn   JOSÉ ", removed: "extra", country: "COSTA\tRica" })

  expect(result).toEqual({
    correct: true,
    results: new Map([
      ["country", "Richtig"],
      ["city", "Richtig"],
    ]),
  })
})

test("grades incorrect and incomplete gaps when one current gap has an answer", () => {
  const result = evaluate({ country: "Spanien", city: "  " })

  expect(result).toEqual({
    correct: false,
    results: new Map([
      ["country", "Falsch"],
      ["city", "Fehlt"],
    ]),
  })
})

test("ignores removed gaps and whitespace-only answers when deciding whether to check", () => {
  expect(evaluate({ removed: "Antwort", city: " \t " })).toBeUndefined()
})

function evaluate(values: Readonly<Record<string, string>>) {
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: FillInTheBlank,
    answersSchema: record(FillInTheBlank.answer),
    feedbacksSchema: record(FillInTheBlank.feedback),
    initialSnapshot: {
      content: geography,
      answers: { [geography.id]: { type: "fill-in-the-blank", values } },
      feedbacks: {},
      attempts: {},
    },
  })
  try {
    const response = FillInTheBlank.inspect(editor.content, editor)
    return response.kind === "evaluable" ? response.evaluate() : undefined
  } finally {
    editor.dispose()
  }
}
