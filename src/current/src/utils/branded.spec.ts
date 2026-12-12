import { expectTypeOf, test } from "bun:test"

import type { Branded } from "./branded.ts"

type FirstId = Branded<string, "FirstId">
type SecondId = Branded<string, "SecondId">

test("branded IDs are strings, but plain strings and other brands are not valid IDs", () => {
  expectTypeOf<FirstId>().toExtend<string>()
  expectTypeOf<string>().not.toExtend<FirstId>()
  expectTypeOf<SecondId>().not.toExtend<FirstId>()
})
