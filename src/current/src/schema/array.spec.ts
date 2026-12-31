import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { object } from "./object.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"

test("array snapshot guards validate each element", () => {
  const schema = array(string())
  expect(schema.isSnapshot(["Ada"])).toBe(true)
  expect(schema.isSnapshot(["Ada", 1])).toBe(false)
  expect(schema.isSnapshot({})).toBe(false)
})

describeWithStores("array schemas", (getStore) => {
  test(".children() returns children in array order", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    expect(root.children().map((child) => child.get())).toEqual(["Ada", "Grace"])
  })

  test(".map() passes each child and its index to the callback", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    expect(root.map((child, index) => `${index}: ${child.get()}`)).toEqual(["0: Ada", "1: Grace"])
  })

  test(".insert() inserts a child at the requested index", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    root.insert(1, "Lin")

    expect(root.snapshot()).toEqual(["Ada", "Lin", "Grace"])
  })

  test(".remove() removes a child from the requested index", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    root.remove(0)

    expect(root.snapshot()).toEqual(["Grace"])
  })

  test(".length reflects inserted and removed children", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    expect(root.length).toBe(2)
    root.insert(1, "Lin")
    expect(root.length).toBe(3)
    root.remove(0)
    expect(root.length).toBe(2)
  })

  test(".snapshot() uses the array subclass override when opened as a root", () => {
    class Names extends array(string()) {
      override snapshot() {
        return super.snapshot().toReversed()
      }
    }

    const root = openRoot(getStore(), Names, ["Ada", "Grace"])

    expect(root.snapshot()).toEqual(["Grace", "Ada"])
  })
})

describe(".defaultValue()", () => {
  test("returns one child by default", () => {
    expect(array(string()).defaultValue()).toEqual([""])
  })

  test("returns no children when defaultLength is zero", () => {
    expect(array(string(), { defaultLength: 0 }).defaultValue()).toEqual([])
  })

  test("creates a distinct default object for each child", () => {
    const defaults = array(object({ name: string() }), { defaultLength: 2 }).defaultValue()

    expect(defaults).toEqual([{ name: "" }, { name: "" }])
    expect(defaults[0]).not.toBe(defaults[1])
  })
})

test.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  "array() throws RangeError for invalid defaultLength: %d",
  (defaultLength) => {
    expect(() => array(string(), { defaultLength })).toThrow(RangeError)
  },
)
