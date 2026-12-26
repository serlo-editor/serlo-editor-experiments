import { beforeEach, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { isTaggedObject, taggedObject } from "./tagged-object.ts"
import type { StoredValueOf } from "./types.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: {} })

describeWithStores("tagged objects", (getStore) => {
  let value: StoredValueOf<typeof choice>

  beforeEach(() => {
    value = openRoot(getStore(), choice, { type: "choice", response: "First" })
  })

  test("reads the discriminator and snapshots edits to fields", () => {
    expect(value.type).toBe("choice")

    value.response.set("Updated")

    expect(value.snapshot()).toEqual({ type: "choice", response: "Updated" })
  })

  test.each([undefined, 3, "toggle"])(
    "rejects malformed stored type (%s) on direct binding",
    (type) => {
      const store = getStore()
      const ref = store.root.getOrCreate(() => choice.create(store, choice.defaultValue()))
      if (type === undefined) store.map.remove(ref, "type")
      else store.map.set(ref, "type", store.cell.create(type))

      expect(() => choice.bind(store, ref)).toThrow(TypeError)
    },
  )

  test.each([
    { api: "isTaggedObject", matches: isTaggedObject },
    {
      api: ".is",
      matches: (definition: typeof choice | typeof toggle, value: StoredValueOf<typeof choice>) =>
        definition.is(value),
    },
  ])("$api recognizes matching discriminators and rejects different ones", ({ matches }) => {
    expect(matches(choice, value)).toBe(true)
    expect(matches(toggle, value)).toBe(false)
  })
})

test("defaults include the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
