import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { boolean, count, identifier, literal, openRoot, string } from "./index.ts"

describeWithStores("primitive schemas", (getStore) => {
  test("reads and edits string documents", () => {
    const root = openRoot(getStore(), string(), "Ada")

    expect(root.get()).toBe("Ada")

    root.set("Grace")

    expect(root.snapshot()).toBe("Grace")
  })

  test("reads and edits boolean documents", () => {
    const root = openRoot(getStore(), boolean(), false)

    expect(root.get()).toBe(false)

    root.set(true)

    expect(root.snapshot()).toBe(true)
  })

  test("counts round-trip zero and positive safe integers", () => {
    const root = openRoot(getStore(), count(), 0)

    expect(root.get()).toBe(0)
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
})

describe("literal", () => {
  describeWithStores("binding", (getStore) => {
    test("binds a literal as its fixed value", () => {
      const schema = literal("choice")

      expect(openRoot(getStore(), schema, schema.defaultValue())).toBe("choice")
    })

    test("rejects stored values that do not match the literal", () => {
      const store = getStore()
      const ref = store.root.getOrCreate(() => store.cell.create("toggle"))

      expect(() => literal("choice").bind(store, ref)).toThrow(TypeError)
    })
  })

  test.each([NaN, Infinity, -Infinity])("rejects non-finite numeric literal %s", (value) => {
    expect(() => literal(value)).toThrow(TypeError)
  })
})

describe("identifier", () => {
  describeWithStores("binding", (getStore) => {
    test("binds a supplied ID as a plain string", () => {
      expect(openRoot(getStore(), identifier(), "saved-id")).toBe("saved-id")
    })

    test("rejects an empty ID on creation and binding", () => {
      const store = getStore()
      const schema = identifier()
      const ref = store.root.getOrCreate(() => store.cell.create(""))

      expect(() => schema.create(store, "")).toThrow(TypeError)
      expect(() => schema.bind(store, ref)).toThrow(TypeError)
    })
  })

  test("defaults are fresh, non-empty IDs", () => {
    const schema = identifier()
    const first = schema.defaultValue()

    expect(first).not.toBe("")
    expect(schema.defaultValue()).not.toBe(first)
  })
})

test("primitive defaults are an empty string and false", () => {
  expect(string().defaultValue()).toBe("")
  expect(boolean().defaultValue()).toBe(false)
  expect(count().defaultValue()).toBe(0)
})

test("string accepts a custom default", () => {
  expect(string("Ada").defaultValue()).toBe("Ada")
})

test("string computes a fresh default on each request", () => {
  let next = 0
  const schema = string(() => `option-${++next}`)

  expect(next).toBe(0)
  expect(schema.defaultValue()).toBe("option-1")
  expect(schema.defaultValue()).toBe("option-2")
})
