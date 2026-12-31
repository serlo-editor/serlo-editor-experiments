import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { boolean, count, identifier, literal, openRoot, string } from "./index.ts"

test("primitive snapshot guards validate their value constraints", () => {
  expect(string().isSnapshot("Ada")).toBe(true)
  expect(string().isSnapshot(1)).toBe(false)
  expect(count().isSnapshot(2)).toBe(true)
  expect(count().isSnapshot(-1)).toBe(false)
  expect(identifier().isSnapshot("")).toBe(false)
  expect(literal("yes").isSnapshot("no")).toBe(false)
})

describe("string()", () => {
  describeWithStores("documents", (getStore) => {
    test("binds a value to its schema class", () => {
      const schema = string()
      const value = openRoot(getStore(), schema, "Ada")

      expect(value instanceof schema).toBe(true)
      expect(value instanceof string()).toBe(false)
      expect(value.constructor).toBe(schema)
    })

    test("reads the initial value", () => {
      const root = openRoot(getStore(), string(), "Ada")

      expect(root.get()).toBe("Ada")
    })

    test("snapshots the edited value", () => {
      const root = openRoot(getStore(), string(), "Ada")

      root.set("Grace")

      expect(root.snapshot()).toBe("Grace")
    })
  })

  describe(".defaultValue()", () => {
    test("returns an empty string by default", () => {
      expect(string().defaultValue()).toBe("")
    })

    test("returns a custom default", () => {
      expect(string("Ada").defaultValue()).toBe("Ada")
    })

    test("computes a fresh default on each request", () => {
      let next = 0
      const schema = string(() => `option-${++next}`)

      expect(next).toBe(0)
      expect(schema.defaultValue()).toBe("option-1")
      expect(schema.defaultValue()).toBe("option-2")
    })
  })
})

describe("boolean()", () => {
  describeWithStores("documents", (getStore) => {
    test("reads the initial value", () => {
      const root = openRoot(getStore(), boolean(), false)

      expect(root.get()).toBe(false)
    })

    test("snapshots the edited value", () => {
      const root = openRoot(getStore(), boolean(), false)

      root.set(true)

      expect(root.snapshot()).toBe(true)
    })
  })

  test(".defaultValue() returns false", () => {
    expect(boolean().defaultValue()).toBe(false)
  })
})

describe("count()", () => {
  describeWithStores("documents", (getStore) => {
    test.each([0, 1, Number.MAX_SAFE_INTEGER])("reads the written value %s", (value) => {
      const root = openRoot(getStore(), count(), value === 0 ? 1 : 0)

      root.set(value)

      expect(root.get()).toBe(value)
    })

    test.each([0, 1, Number.MAX_SAFE_INTEGER])("snapshots the written value %s", (value) => {
      const root = openRoot(getStore(), count(), value === 0 ? 1 : 0)

      root.set(value)

      expect(root.snapshot()).toBe(value)
    })

    for (const invalid of [-1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      test(`reject invalid count ${invalid} on creation`, () => {
        expect(() => count().create(getStore(), invalid)).toThrow(TypeError)
      })

      test(`reject invalid count ${invalid} on writes without changing the value`, () => {
        const root = openRoot(getStore(), count(), 2)

        expect(() => root.set(invalid)).toThrow(TypeError)
        expect(root.get()).toBe(2)
      })
    }
  })

  test(".defaultValue() returns zero", () => {
    expect(count().defaultValue()).toBe(0)
  })
})

describe("literal()", () => {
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

describe("identifier()", () => {
  describeWithStores("binding", (getStore) => {
    test("binds a supplied ID as a plain string", () => {
      expect(openRoot(getStore(), identifier(), "saved-id")).toBe("saved-id")
    })

    test("rejects an empty ID on creation", () => {
      expect(() => identifier().create(getStore(), "")).toThrow(TypeError)
    })

    test("rejects an empty ID on binding", () => {
      const store = getStore()
      const ref = store.root.getOrCreate(() => store.cell.create(""))

      expect(() => identifier().bind(store, ref)).toThrow(TypeError)
    })
  })

  test(".defaultValue() returns a non-empty ID", () => {
    expect(identifier().defaultValue()).not.toBe("")
  })

  test(".defaultValue() returns a fresh ID on each request", () => {
    const schema = identifier()
    const first = schema.defaultValue()

    expect(schema.defaultValue()).not.toBe(first)
  })
})
