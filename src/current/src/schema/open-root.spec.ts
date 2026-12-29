import { expect, mock, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"

describeWithStores("openRoot()", (getStore) => {
  test("reopens existing content instead of replacing it with a new initial snapshot", () => {
    const store = getStore()
    const schema = string()
    const first = openRoot(store, schema, "Initial")
    first.set("Saved")

    const reopened = openRoot(store, schema, "Ignored")

    expect(reopened.snapshot()).toBe("Saved")
  })

  test("initializes a root in one notification", () => {
    const store = getStore()
    const schema = string()
    const listener = mock(() => {})
    store.subscribe(listener)

    openRoot(store, schema, schema.defaultValue())

    expect(listener).toHaveBeenCalledTimes(1)
  })

  test("initializes a root in one revision", () => {
    const store = getStore()
    const schema = string()

    openRoot(store, schema, schema.defaultValue())

    expect(store.getRevision()).toBe(1)
  })
})
