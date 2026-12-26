import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { isTaggedObject, taggedObject } from "./tagged-object.ts"
import type { StoredValueOf } from "./types.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: {} })

describeWithStores("tagged objects", (getStore) => {
  test("reads the discriminator and snapshots edits to fields", () => {
    const value = openRoot(getStore(), choice, { type: "choice", response: "First" })
    expect(value.type).toBe("choice")

    value.response.set("Updated")

    expect(value.snapshot()).toEqual({ type: "choice", response: "Updated" })
  })

  test.each([
    { api: "isTaggedObject", matches: isTaggedObject },
    {
      api: ".is",
      matches: (definition: typeof choice | typeof toggle, value: StoredValueOf<typeof choice>) =>
        definition.is(value),
    },
  ])("$api recognizes matching discriminators and rejects different ones", ({ matches }) => {
    const value = openRoot(getStore(), choice, { type: "choice", response: "First" })
    expect(matches(choice, value)).toBe(true)
    expect(matches(toggle, value)).toBe(false)
  })

  test.each([
    { label: "missing", type: undefined },
    { label: "non-string", type: 42 },
    { label: "wrong", type: "toggle" },
  ])("rejects a $label tag on direct binding", ({ type }) => {
    const store = getStore()
    const ref = store.transact(() =>
      store.root.getOrCreate(() =>
        store.map.create({
          ...(type === undefined ? {} : { type: store.cell.create(type) }),
          response: store.cell.create("First"),
        }),
      ),
    )

    expect(() => choice.bind(store, ref)).toThrow(TypeError)
  })
})

test("defaults include the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
