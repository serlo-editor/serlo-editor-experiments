import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { boolean, string } from "./primitives.ts"

describeWithStores("primitive schemas", (getStore) => {
  test("reads and edits string documents", () => {
    const root = openRoot(getStore(), string(), "Ada")

    expect(root.get() satisfies string).toBe("Ada")

    root.set("Grace")

    expect(root.snapshot()).toBe("Grace")
  })

  test("reads and edits boolean documents", () => {
    const root = openRoot(getStore(), boolean(), false)

    expect(root.get() satisfies boolean).toBe(false)

    root.set(true)

    expect(root.snapshot()).toBe(true)
  })

  test("rejects a non-string stored cell", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create(false))

    expect(() => string().bind(store, ref).get()).toThrow(TypeError)
  })

  test("rejects a non-boolean stored cell", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("false"))

    expect(() => boolean().bind(store, ref).snapshot()).toThrow(TypeError)
  })
})

test("primitive defaults are an empty string and false", () => {
  expect(string().defaultValue()).toBe("")
  expect(boolean().defaultValue()).toBe(false)
})
