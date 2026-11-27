import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"

describeWithStores("document roots", (getStore) => {
  test("opens the initial snapshot", () => {
    const root = openRoot(getStore(), string(), "Initial")

    expect(root.snapshot()).toBe("Initial")
  })

  test("reopens existing content instead of replacing it with a new initial snapshot", () => {
    const store = getStore()
    const schema = string()
    const first = openRoot(store, schema, "Initial")
    first.set("Saved")

    const reopened = openRoot(store, schema, "Ignored")

    expect(reopened.snapshot()).toBe("Saved")
  })
})
