import { expectTypeOf, test } from "bun:test"

test("JSON.parse returns unknown", () => {
  expectTypeOf(JSON.parse("null")).toBeUnknown()
})
