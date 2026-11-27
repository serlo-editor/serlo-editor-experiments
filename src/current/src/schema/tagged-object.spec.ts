import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { isTaggedObject, taggedObject } from "./tagged-object.ts"
import type { SnapshotOf } from "./types.ts"

describeWithStores("tagged objects", (getStore) => {
  test("provides a typed default with its fixed discriminator", () => {
    const schema = taggedObject({ type: "choice", fields: { response: string() } })

    expect(schema.defaultValue() satisfies SnapshotOf<typeof schema>).toEqual({
      type: "choice",
      response: "",
    })
  })

  test("reads the discriminator and snapshots edits to fields", () => {
    const schema = taggedObject({ type: "choice", fields: { response: string() } })
    const initial = { type: "choice", response: "First" } satisfies SnapshotOf<typeof schema>
    const value = openRoot(getStore(), schema, initial)

    expect(value.type satisfies "choice").toBe("choice")
    expect(value.snapshot()).toEqual({ type: "choice", response: "First" })

    value.response.set("Updated")

    expect(value.snapshot()).toEqual({ type: "choice", response: "Updated" })
  })

  test("recognizes matching discriminator and rejects a different one", () => {
    const choice = taggedObject({ type: "choice", fields: { response: string() } })
    const toggle = taggedObject({ type: "toggle", fields: {} })
    const value = openRoot(getStore(), choice, { type: "choice", response: "First" })

    expect(isTaggedObject(choice, value)).toBe(true)
    expect(isTaggedObject(toggle, value)).toBe(false)
  })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
