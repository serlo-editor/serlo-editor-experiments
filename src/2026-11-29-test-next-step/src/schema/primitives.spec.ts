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
    const ref = store.transact((write) => write.root.save(store.cell.create(false)))

    expect(() => string().bind(store, ref).get()).toThrow(TypeError)
  })

  test("rejects a non-boolean stored cell", () => {
    const store = getStore()
    const ref = store.transact((write) => write.root.save(store.cell.create("false")))

    expect(() => boolean().bind(store, ref).snapshot()).toThrow(TypeError)
  })
})

test("string defaults to an empty string", () => {
  expect(string().defaultValue() satisfies string).toBe("")
})

test("boolean defaults to false", () => {
  expect(boolean().defaultValue() satisfies boolean).toBe(false)
})
