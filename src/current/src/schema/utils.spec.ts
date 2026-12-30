import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"

describeWithStores("schema instances", (getStore) => {
  test("recognizes bound values of non-object class schemas", () => {
    const schema = array(string())
    const value: unknown = openRoot(getStore(), schema, ["Ada"])

    expect(value instanceof array(string())).toBe(false)
    expect({} instanceof schema).toBe(false)
    if (!(value instanceof schema)) throw new Error("Expected schema value")
    expect(value.children()[0]?.get()).toBe("Ada")
  })
})
