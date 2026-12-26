import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array, block, openRoot, string, type SnapshotOf } from "./index.ts"

const choice = block({
  type: "choice",
  fields: { question: string(), answers: array(string()) },
  render: ({ value }) => value.question.get(),
})

describeWithStores("block schemas", (getStore) => {
  test("opening a saved block preserves its identity, type and fields", () => {
    const saved: SnapshotOf<typeof choice> = {
      id: "saved-id",
      type: "choice",
      question: "Which answer?",
      answers: ["First"],
    }

    const value = openRoot(getStore(), choice, saved)

    expect(value.id).toBe("saved-id")
    expect(value.type).toBe("choice")
    expect(value.question.get()).toBe("Which answer?")
    expect(value.snapshot()).toEqual(saved)
  })

  test.each([
    { label: "a missing tag", id: "saved-id", type: undefined },
    { label: "a non-string tag", id: "saved-id", type: 42 },
    { label: "a wrong tag", id: "saved-id", type: "other" },
    { label: "a missing ID", id: undefined, type: "choice" },
    { label: "a non-string ID", id: 42, type: "choice" },
    { label: "an empty ID", id: "", type: "choice" },
  ])("rejects $label on direct binding", ({ id, type }) => {
    const store = getStore()
    const ref = store.transact(() =>
      store.root.getOrCreate(() =>
        store.map.create({
          ...(id === undefined ? {} : { id: store.cell.create(id) }),
          ...(type === undefined ? {} : { type: store.cell.create(type) }),
          question: store.cell.create("Which answer?"),
          answers: store.array.create([]),
        }),
      ),
    )

    expect(() => choice.bind(store, ref)).toThrow(TypeError)
  })
})

test("new snapshots get distinct IDs and ignore caller-supplied identity and type", () => {
  const fields = { id: "caller", type: "other", question: "Which?", answers: ["First"] }

  const first = choice.createSnapshot(fields)
  const second = choice.createSnapshot(fields)

  expect(first).toEqual({
    id: expect.any(String),
    type: "choice",
    question: "Which?",
    answers: ["First"],
  })
  expect(first.id).not.toBe("caller")
  expect(second.id).not.toBe(first.id)
})

test("snapshots are independent of later edits to caller fields", () => {
  const answers = ["First"]
  const snapshot = choice.createSnapshot({ question: "Which?", answers })

  answers[0] = "Changed"

  expect(snapshot.answers).toEqual(["First"])
})

test("default blocks have a fresh ID and each field's default value", () => {
  const first = choice.defaultValue()
  const second = choice.defaultValue()

  expect(first).toEqual({ id: expect.any(String), type: "choice", question: "", answers: [""] })
  expect(second.id).not.toBe(first.id)
})

test("rejects an empty block type", () => {
  expect(() => block({ type: "", fields: {}, render: () => null })).toThrow(TypeError)
})

test("rejects a field that conflicts with the block definition", () => {
  expect(() =>
    block({ type: "bad", fields: { definition: string() }, render: () => null }),
  ).toThrow(TypeError)
})
