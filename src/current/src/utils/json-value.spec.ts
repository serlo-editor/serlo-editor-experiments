import { expectTypeOf, test } from "bun:test"

import type { JSONValue } from "./json-value.ts"

test("JSONValue accepts nested JSON but not undefined or functions", () => {
  expectTypeOf<{
    values: readonly [null, false, 42, "text", { nested: true }]
  }>().toExtend<JSONValue>()
  expectTypeOf<undefined>().not.toExtend<JSONValue>()
  expectTypeOf<() => void>().not.toExtend<JSONValue>()
})
