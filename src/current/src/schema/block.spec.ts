import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array, block, openRoot, string, type SnapshotOf } from "./index.ts"
import { testSchemaInstance } from "./test-utils.ts"

const choice = block({
  type: "choice",
  fields: { question: string(), answers: array(string()) },
  render: ({ value }) => value.question.get(),
})

testSchemaInstance("block", choice, choice.defaultValue())

describeWithStores("block schemas", (getStore) => {
  test(".snapshot() preserves a saved block snapshot", () => {
    const saved: SnapshotOf<typeof choice> = {
      id: "saved-id",
      type: "choice",
      question: "Which answer?",
      answers: ["First"],
    }

    const value = openRoot(getStore(), choice, saved)

    expect(value.snapshot()).toEqual(saved)
  })

  test("exposes a saved block's identity, type and fields", () => {
    const value = openRoot(getStore(), choice, {
      id: "saved-id",
      type: "choice",
      question: "Which answer?",
      answers: ["First"],
    })

    expect(value.id).toBe("saved-id")
    expect(value.type).toBe("choice")
    expect(value.question.get()).toBe("Which answer?")
  })

  test("exposes the block definition", () => {
    const value = openRoot(getStore(), choice, choice.defaultValue())

    expect(value.constructor).toBe(choice)
  })
})

describe("block().createSnapshot()", () => {
  test("ignores caller-supplied identity and type", () => {
    const fields = { id: "caller", type: "other", question: "Which?", answers: ["First"] }

    const first = choice.createSnapshot(fields)

    expect(first).toEqual({
      id: expect.any(String),
      type: "choice",
      question: "Which?",
      answers: ["First"],
    })
    expect(first.id).not.toBe("caller")
  })

  test("generates distinct IDs", () => {
    const first = choice.createSnapshot({ question: "Which?", answers: ["First"] })
    const second = choice.createSnapshot({ question: "Which?", answers: ["First"] })

    expect(second.id).not.toBe(first.id)
  })

  test("copies caller fields", () => {
    const answers = ["First"]
    const snapshot = choice.createSnapshot({ question: "Which?", answers })

    answers[0] = "Changed"

    expect(snapshot.answers).toEqual(["First"])
  })
})

describe("block().defaultValue()", () => {
  test("includes each field's default value", () => {
    expect(choice.defaultValue()).toEqual({
      id: expect.any(String),
      type: "choice",
      question: "",
      answers: [""],
    })
  })

  test("generates distinct IDs", () => {
    expect(choice.defaultValue().id).not.toBe(choice.defaultValue().id)
  })
})

describe("block()", () => {
  test("rejects an empty type", () => {
    expect(() => block({ type: "", fields: {}, render: () => null })).toThrow(TypeError)
  })

  test("rejects a field that conflicts with the block definition", () => {
    expect(() =>
      block({ type: "bad", fields: { definition: string() }, render: () => null }),
    ).toThrow(TypeError)
  })
})
