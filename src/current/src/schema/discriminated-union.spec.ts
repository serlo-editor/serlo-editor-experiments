import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array, boolean, discriminatedUnion, openRoot, string, taggedObject } from "./index.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: { enabled: boolean() } })
const schema = discriminatedUnion([choice, toggle])

describe("discriminatedUnion()", () => {
  test("defaults to the first declared member", () => {
    expect(schema.defaultValue()).toEqual({ type: "choice", response: "" })
    expect(discriminatedUnion([toggle, choice]).defaultValue()).toEqual({
      type: "toggle",
      enabled: false,
    })
  })

  test("rejects duplicate member types", () => {
    expect(() => discriminatedUnion([choice, choice])).toThrow(TypeError)
  })
})

describeWithStores("discriminated unions", (getStore) => {
  test("recognizes bound members, not unrelated schemas with the same tag", () => {
    const value = openRoot(getStore(), choice, { type: "choice", response: "Ada" })
    const unrelated = taggedObject({ type: "choice", fields: { response: string() } })
    const other = unrelated.bind(
      getStore(),
      unrelated.create(getStore(), { type: "choice", response: "Other" }),
    )

    expect(value instanceof schema).toBe(true)
    expect(other instanceof schema).toBe(false)
    expect(value.constructor).toBe(choice)
  })

  test("the discriminator selects each member's typed fields", () => {
    const root = openRoot(getStore(), array(schema), [
      { type: "choice", response: "First" },
      { type: "toggle", enabled: false },
    ])

    const values = root.map((child) =>
      child.type === "choice" ? child.response.get() : child.enabled.get(),
    )
    expect(values).toEqual(["First", false])
  })

  test.each([
    { label: "unknown", type: "unknown" },
    { label: "non-string", type: 1 },
    { label: "missing", type: undefined },
  ])("rejects a $label stored discriminator", ({ type }) => {
    const store = getStore()
    const ref = store.root.getOrCreate(() =>
      store.map.create(type === undefined ? {} : { type: store.cell.create(type) }),
    )

    expect(() => schema.bind(store, ref)).toThrow(TypeError)
  })
})
