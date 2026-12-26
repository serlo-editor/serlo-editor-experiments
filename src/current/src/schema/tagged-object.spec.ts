import { beforeEach, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import type { ObjectFields } from "./object.ts"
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

describeWithStores("direct tagged binding", (getStore) => {
  test.each([
    { label: "wrong", storedType: "toggle" },
    { label: "non-string", storedType: 1 },
    { label: "missing", storedType: undefined },
  ])("rejects a $label stored discriminator", ({ storedType }) => {
    const store = getStore()
    const ref = store.root.getOrCreate(() =>
      store.map.create({
        response: store.cell.create("First"),
        ...(storedType === undefined ? {} : { type: store.cell.create(storedType) }),
      }),
    )

    expect(() => choice.bind(store, ref)).toThrow(TypeError)
  })
})

test.each(["type", "snapshot"])("rejects the reserved field %s", (key) => {
  const fields: ObjectFields = { [key]: string() }

  expect(() => taggedObject({ type: "choice", fields })).toThrow(TypeError)
})

test("defaults include the fixed discriminator", () => {
  expect(choice.defaultValue()).toEqual({ type: "choice", response: "" })
})

test("rejects an empty discriminator", () => {
  expect(() => taggedObject({ type: "", fields: {} })).toThrow(TypeError)
})
