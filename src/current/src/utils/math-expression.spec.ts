import { expect, test } from "bun:test"

import { isSameValue } from "./arithmetic.ts"
import { getExpressionEvaluator, loadExpressionEvaluator } from "./math-expression.ts"

test.each([
  { a: "2", b: "sqrt(4)", same: true },
  { a: "2 pi", b: "pi * 2,0", same: true },
  { a: "0", b: "sin(0)", same: true },
  { a: "0,3", b: "0,1 + 0,2", same: true },
  { a: "0,5", b: "1 : 2", same: true },
  { a: "3", b: "log(8, 2)", same: true },
  { a: "2", b: "sqrt(5)", same: false },
  { a: "San José", b: "San José", same: false },
  { a: "sqrt(-1)", b: "sqrt(-1)", same: false },
])("$a and $b have the same value: $same", async ({ a, b, same }) => {
  await loadExpressionEvaluator()
  expect(isSameValue(a, b, getExpressionEvaluator())).toBe(same)
})
