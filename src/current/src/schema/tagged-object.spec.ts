import { beforeEach, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { taggedObject } from "./tagged-object.ts"
import type { StoredValueOf } from "./types.ts"

const choice = taggedObject({ type: "choice", fields: { response: string() } })
const toggle = taggedObject({ type: "toggle", fields: {} })

describeWithStores("tagged objects", (getStore) => {
  let value: StoredValueOf<typeof choice>

  beforeEach(() => {
    value = openRoot(getStore(), choice, { type: "choice", response: "First" })
  })

  test("exposes the discriminator", () => {
    expect(value.type).toBe("choice")
  })

  test("snapshots edits to fields", () => {
    value.response.set("Updated")

    expect(value.snapshot()).toEqual({ type: "choice", response: "Updated" })
  })

  test(".is() recognizes a matching discriminator", () => {
    expect(choice.is(value)).toBe(true)
  })

  test(".is() rejects a different discriminator", () => {
    expect(toggle.is(value)).toBe(false)
  })
})

test("taggedObject().defaultValue() includes the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("taggedObject() rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
