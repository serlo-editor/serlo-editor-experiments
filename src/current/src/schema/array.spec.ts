import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { string } from "./primitives.ts"
import { openRoot } from "./root.ts"

describeWithStores("array schemas", (getStore) => {
  test("reads children and maps them with their indexes", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    expect(root.snapshot()).toEqual(["Ada", "Grace"])
    expect(root.children().map((child) => child.get())).toEqual(["Ada", "Grace"])
    expect(root.map((child, index) => `${index}: ${child.get()}`)).toEqual(["0: Ada", "1: Grace"])
  })

  test("inserts and removes children", () => {
    const root = openRoot(getStore(), array(string()), ["Ada", "Grace"])

    root.insert(1, "Lin")
    expect(root.length).toBe(3)
    expect(root.snapshot()).toEqual(["Ada", "Lin", "Grace"])

    root.remove(0)
    expect(root.length).toBe(2)
    expect(root.snapshot()).toEqual(["Lin", "Grace"])
  })

  test("defaults to one child and supports zero", () => {
    expect(array(string()).defaultValue()).toEqual([""])
    expect(array(string(), { defaultLength: 0 }).defaultValue()).toEqual([])
    expect(array(string(), { defaultLength: 2 }).defaultValue()).toEqual(["", ""])
  })

  test("creates independent default children", () => {
    const schema = array(string(), { defaultLength: 2 })
    const root = openRoot(getStore(), schema, schema.defaultValue())
    const children = root.children()

    children[0]!.set("Ada")

    expect(children.map((child) => child.get())).toEqual(["Ada", ""])
  })

  test.each([-1, 0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1])(
    "rejects an invalid default length: %s",
    (defaultLength) => {
      expect(() => array(string(), { defaultLength })).toThrow(RangeError)
    },
  )
})
