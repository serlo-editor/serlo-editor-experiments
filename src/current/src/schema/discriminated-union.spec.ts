import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { discriminatedUnion } from "./discriminated-union.ts"
import { boolean, string } from "./primitives.ts"
import { openRoot } from "./root.ts"
import { taggedObject } from "./tagged-object.ts"
import type { SnapshotOf } from "./types.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: { enabled: boolean() } })

describeWithStores("discriminated unions", (getStore) => {
  test("binds each member with its own fields and literal type", () => {
    const schema = discriminatedUnion([choice, toggle])
    const initial = [
      { type: "choice", response: "First" },
      { type: "toggle", enabled: false },
    ] satisfies SnapshotOf<typeof schema>[]
    const root = openRoot(getStore(), array(schema), initial)

    expect(root.snapshot()).toEqual([
      { type: "choice", response: "First" },
      { type: "toggle", enabled: false },
    ])
    const [first, second] = root.children()
    if (first?.type !== "choice" || second?.type !== "toggle") {
      throw new Error("Expected choice and toggle.")
    }
    expect(first.response.get() satisfies string).toBe("First")
    expect(second.enabled.get() satisfies boolean).toBe(false)
  })

  test("updates fields on both union members", () => {
    const schema = discriminatedUnion([choice, toggle])
    const root = openRoot(getStore(), array(schema), [
      { type: "choice", response: "First" },
      { type: "toggle", enabled: false },
    ])
    const [first, second] = root.children()
    if (first?.type !== "choice" || second?.type !== "toggle") {
      throw new Error("Expected choice and toggle.")
    }

    first.response.set("Updated")
    second.enabled.set(true)

    expect(root.snapshot()).toEqual([
      { type: "choice", response: "Updated" },
      { type: "toggle", enabled: true },
    ])
  })

  test("defaults to the first definition in declared order", () => {
    const schema = discriminatedUnion([choice, toggle])
    const initial = schema.defaultValue() satisfies SnapshotOf<typeof schema>
    expect(initial).toEqual({ type: "choice", response: "" })
    expect(discriminatedUnion([toggle, choice]).defaultValue()).toEqual({
      type: "toggle",
      enabled: false,
    })
  })

  test("binds the member selected by a stored discriminator", () => {
    const store = getStore()
    const schema = discriminatedUnion([choice, toggle])
    const ref = store.root.getOrCreate(() =>
      schema.create(store, { type: "toggle", enabled: true }),
    )

    expect(schema.bind(store, ref).snapshot()).toEqual({ type: "toggle", enabled: true })
  })

  test("rejects an unknown stored discriminator", () => {
    const store = getStore()
    const schema = discriminatedUnion([choice, toggle])
    const ref = store.root.getOrCreate(() =>
      schema.create(store, { type: "choice", response: "First" }),
    )
    store.transact((write) => write.map.set(ref, "type", store.cell.create("other")))

    expect(() => schema.bind(store, ref)).toThrow(TypeError)
  })

  test("rejects a non-string stored discriminator", () => {
    const store = getStore()
    const schema = discriminatedUnion([choice, toggle])
    const ref = store.root.getOrCreate(() =>
      schema.create(store, { type: "choice", response: "First" }),
    )
    store.transact((write) => write.map.set(ref, "type", store.cell.create(1)))

    expect(() => schema.bind(store, ref)).toThrow(TypeError)
  })

  test("rejects a missing stored discriminator", () => {
    const store = getStore()
    const schema = discriminatedUnion([choice, toggle])
    const ref = store.root.getOrCreate(() =>
      schema.create(store, { type: "choice", response: "First" }),
    )
    store.transact((write) => write.map.remove(ref, "type"))

    expect(() => schema.bind(store, ref)).toThrow(TypeError)
  })
})

test("rejects duplicate member types", () => {
  expect(() => discriminatedUnion([choice, choice])).toThrow(TypeError)
})
