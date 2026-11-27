import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { string } from "./primitives.ts"
import { openRoot } from "./root.ts"

describeWithStores("document roots", (getStore) => {
  test("opens the initial snapshot", () => {
    const root = openRoot(getStore(), string(), "Initial")

    expect(root.snapshot()).toBe("Initial")
  })

  test("snapshots changes to the root value", () => {
    const root = openRoot(getStore(), string(), "Initial")

    root.set("Changed")

    expect(root.snapshot()).toBe("Changed")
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
