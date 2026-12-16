import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { isTaggedObject, taggedObject } from "./tagged-object.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })

describeWithStores("tagged objects", (getStore) => {
  test("reads the discriminator and snapshots edits to fields", () => {
    const value = openRoot(getStore(), choice, { type: "choice", response: "First" })
    expect(value.type satisfies "choice").toBe("choice")

    value.response.set("Updated")

    expect(value.snapshot()).toEqual({ type: "choice", response: "Updated" })
  })

  test("recognizes matching discriminator and rejects a different one", () => {
    const toggle = taggedObject({ type: "toggle", fields: {} })
    const value = openRoot(getStore(), choice, choice.defaultValue())

    expect(isTaggedObject(choice, value)).toBe(true)
    expect(isTaggedObject(toggle, value)).toBe(false)
  })
})

test("defaults include the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
