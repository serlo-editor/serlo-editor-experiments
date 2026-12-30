import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { isBoundToSchema } from "./utils.ts"

describeWithStores("isBoundToSchema", (getStore) => {
  test("recognizes bound values of non-object class schemas", () => {
    const schema = array(string())
    const value: unknown = openRoot(getStore(), schema, ["Ada"])

    expect(isBoundToSchema(array(string()), value)).toBe(false)
    expect(isBoundToSchema(schema, {})).toBe(false)
    if (!isBoundToSchema(schema, value)) throw new Error("Expected schema value")
    expect(value.children()[0]?.get()).toBe("Ada")
  })
})
