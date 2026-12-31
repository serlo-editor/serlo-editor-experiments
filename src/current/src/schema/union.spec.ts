import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array, boolean, union, openRoot, string, taggedObject, object, count } from "./index.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: { enabled: boolean() } })
const schema = union([choice, toggle])

describe("union()", () => {
  test("defaults to the first declared member", () => {
    expect(schema.defaultValue()).toEqual({ type: "choice", response: "" })
    expect(union([toggle, choice]).defaultValue()).toEqual({ type: "toggle", enabled: false })
  })

  test("validates complete snapshots", () => {
    expect(schema.isSnapshot({ type: "choice", response: "Ada" })).toBe(true)
    expect(schema.isSnapshot({ type: "choice" })).toBe(false)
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

  test("uses the first matching variant for snapshots and stored values", () => {
    const first = object({ name: string() })
    const second = object({ name: string() })
    const values = union([first, second])
    const store = getStore()
    const value = openRoot(store, values, { name: "Ada" })
    expect(value.constructor).toBe(first)
    expect(value.snapshot()).toEqual({ name: "Ada" })
  })

  test("selects untagged variants by their stored contents", () => {
    const text = object({ value: string() })
    const number = object({ value: count() })
    const values = union([text, number])
    const store = getStore()
    const root = openRoot(store, array(values), [{ value: "Ada" }, { value: 3 }])
    expect(root.children().map((value) => value.constructor)).toEqual([text, number])
    expect(root.snapshot()).toEqual([{ value: "Ada" }, { value: 3 }])
  })

  test("tagged variants dispatch without reading content fields", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() =>
      store.map.create({ type: store.cell.create("choice") }),
    )
    expect(choice.matchesStored(store, ref)).toBe(true)
    expect(schema.bind(store, ref).constructor).toBe(choice)
    expect(choice.isSnapshot({ type: "choice" })).toBe(false)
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
