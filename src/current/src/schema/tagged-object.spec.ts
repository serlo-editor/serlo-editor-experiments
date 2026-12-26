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

  test("recognizes matching discriminator and rejects a different one", () => {
    expect(isTaggedObject(choice, value)).toBe(true)
    expect(isTaggedObject(toggle, value)).toBe(false)
  })

  test("is matches the discriminator", () => {
    expect(choice.is(value)).toBe(true)
    expect(toggle.is(value)).toBe(false)
  })
})

test("defaults include the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
