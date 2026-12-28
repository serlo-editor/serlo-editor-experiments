import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { object } from "./object.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"

describeWithStores("array schemas", (getStore) => {
  test("reads children and maps them with their indexes", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    expect(root.children().map((child) => child.get())).toEqual(["Ada", "Grace"])
    expect(root.map((child, index) => `${index}: ${child.get()}`)).toEqual(["0: Ada", "1: Grace"])
  })

  test(".insert() inserts a child at the requested index", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    root.insert(1, "Lin")

    expect(root.length).toBe(3)
    expect(root.snapshot()).toEqual(["Ada", "Lin", "Grace"])
  })

  test(".remove() removes a child at the requested index", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    root.remove(0)

    expect(root.length).toBe(1)
    expect(root.snapshot()).toEqual(["Grace"])
  })

  test("binds a subclass", () => {
    class Names extends array(string()) {
      override snapshot() {
        return super.snapshot().toReversed()
      }
    }

    const root = openRoot(getStore(), Names, ["Ada", "Grace"])

    expect(root.snapshot()).toEqual(["Grace", "Ada"])
  })
})

test("array defaults to one child and supports zero", () => {
  expect(array(string()).defaultValue()).toEqual([""])
  expect(array(string(), { defaultLength: 0 }).defaultValue()).toEqual([])
})

test("array creates independent object defaults", () => {
  const defaults = array(object({ name: string() }), { defaultLength: 2 }).defaultValue()

  expect(defaults).toEqual([{ name: "" }, { name: "" }])
  expect(defaults[0]).not.toBe(defaults[1])
})

test.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  "array rejects an invalid default length: %s",
  (defaultLength) => {
    expect(() => array(string(), { defaultLength })).toThrow(RangeError)
  },
)
