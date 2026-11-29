import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array, object, string, boolean, block } from "./index.ts"
import { openRoot } from "./open-root.ts"

function choice() {
  return block({
    type: "choice",
    fields: {
      question: string(),
      answers: array(object({ text: string(), correct: boolean() })),
      explanation: string(),
    },
    render({ value }) {
      return value.question.get() satisfies string
    },
  })
}

function choiceFields(question = "Which answer?") {
  return { question, answers: [{ text: "First", correct: true }], explanation: "Because" }
}

describeWithStores("block schemas", (getStore) => {
  test("opens a block with its stored identity, type, and fields", () => {
    const schema = choice()
    const initial = { id: "saved-id", type: "choice" as const, ...choiceFields() }

    const value = openRoot(getStore(), schema, initial)

    expect(value.id satisfies string).toBe("saved-id")
    expect(value.type satisfies "choice").toBe("choice")
    expect(value.question.get() satisfies string).toBe("Which answer?")
    expect(value.snapshot()).toEqual({
      id: "saved-id",
      type: "choice",
      question: "Which answer?",
      answers: [{ text: "First", correct: true }],
      explanation: "Because",
    })
  })
})

test("creates flat block snapshots with distinct identities", () => {
  const schema = choice()

  const first = schema.createSnapshot(choiceFields())
  const second = schema.createSnapshot(choiceFields())

  expect(first).toEqual({
    id: expect.any(String),
    type: "choice",
    question: "Which answer?",
    answers: [{ text: "First", correct: true }],
    explanation: "Because",
  })
  expect(first.id).not.toBe("")
  expect(second.id).not.toBe(first.id)
})

test("snapshot creation copies nested caller fields", () => {
  const schema = choice()
  const fields = choiceFields()

  const snapshot = schema.createSnapshot(fields)
  fields.answers[0]!.text = "Caller changed"

  expect(snapshot.answers).toEqual([{ text: "First", correct: true }])
})

test("snapshot creation replaces caller-provided identity and type", () => {
  const schema = choice()
  const callerFields = { id: "caller", type: "other", ...choiceFields() }

  const snapshot = schema.createSnapshot(callerFields)

  expect(snapshot.id).not.toBe("caller")
  expect(snapshot.type).toBe("choice")
})

test("generates distinct default block identities across calls", () => {
  const schema = choice()

  const first = schema.defaultValue()
  const second = schema.defaultValue()

  expect(first.id).not.toBe("")
  expect(first.id).not.toBe(second.id)
})

test("rejects an empty block type", () => {
  expect(() => block({ type: "", fields: {}, render: () => null })).toThrow(TypeError)
})

test("rejects a block field that conflicts with its definition", () => {
  expect(() =>
    block({ type: "bad", fields: { definition: string() }, render: () => null }),
  ).toThrow(TypeError)
})
