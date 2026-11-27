import { expect, test } from "bun:test"

import { richTextDefinition } from "@editor/rich-text"
import { describeWithStores } from "@editor/test-utils"

import { object, richText, string, array, boolean, block } from "./index.ts"
import { openRoot } from "./root.ts"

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

  test("updates a block field in its snapshot", () => {
    const schema = choice()
    const value = openRoot(getStore(), schema, {
      id: "saved-id",
      type: "choice",
      ...choiceFields(),
    })

    value.question.set("Updated")

    expect(value.snapshot()).toEqual({
      id: "saved-id",
      type: "choice",
      question: "Updated",
      answers: [{ text: "First", correct: true }],
      explanation: "Because",
    })
  })

  test("reopening a store preserves its existing block instead of replacing it", () => {
    const store = getStore()
    const schema = choice()
    openRoot(store, schema, { id: "saved-id", type: "choice", ...choiceFields() })

    const reopened = openRoot(store, schema, {
      id: "new-id",
      type: "choice",
      ...choiceFields("Ignored"),
    })

    expect(reopened.snapshot()).toEqual({
      id: "saved-id",
      type: "choice",
      question: "Which answer?",
      answers: [{ text: "First", correct: true }],
      explanation: "Because",
    })
  })

  test("includes rich-text content in snapshots without internal editor IDs", () => {
    const schema = block({
      type: "text",
      fields: { body: richText({ definition: richTextDefinition.inline() }) },
      render: () => null,
    })
    const body = { type: "doc", content: [{ type: "inlineBlock" }] }

    const value = openRoot(getStore(), schema, { id: "text-id", type: "text", body })

    expect(value.snapshot()).toEqual({ id: "text-id", type: "text", body })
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

test("generates distinct default identities within an array and across calls", () => {
  const schema = array(block({ type: "note", fields: { text: string() }, render: () => null }), {
    defaultLength: 2,
  })

  const first = schema.defaultValue()
  const second = schema.defaultValue()

  expect(first).toEqual([
    { id: expect.any(String), type: "note", text: "" },
    { id: expect.any(String), type: "note", text: "" },
  ])
  expect(first[0]!.id).not.toBe(first[1]!.id)
  expect(first[0]!.id).not.toBe(second[0]!.id)
})

test("rejects an empty block type", () => {
  expect(() => block({ type: "", fields: {}, render: () => null })).toThrow(TypeError)
})

test.each(["id", "type", "definition"] as const)("rejects the reserved block field %s", (field) => {
  expect(() => block({ type: "bad", fields: { [field]: string() }, render: () => null })).toThrow(
    TypeError,
  )
})
