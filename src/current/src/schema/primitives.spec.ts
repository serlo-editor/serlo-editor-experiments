import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { openRoot } from "./open-root.ts"
import { boolean, count, string } from "./primitives.ts"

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

  test("counts round-trip zero and positive safe integers", () => {
    const root = openRoot(getStore(), count(), 0)

    expect(root.get() satisfies number).toBe(0)
    root.set(1)
    expect(root.snapshot()).toBe(1)
    root.set(Number.MAX_SAFE_INTEGER)
    expect(root.get()).toBe(Number.MAX_SAFE_INTEGER)
    root.set(0)
    expect(root.snapshot()).toBe(0)
  })

  for (const invalid of [-1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    test(`rejects invalid count ${invalid} on creation and writes`, () => {
      const store = getStore()
      expect(() => count().create(store, invalid)).toThrow(TypeError)

      const root = openRoot(store, count(), 2)
      expect(() => root.set(invalid)).toThrow(TypeError)
      expect(root.get()).toBe(2)
    })
  }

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
  expect(count().defaultValue()).toBe(0)
})
