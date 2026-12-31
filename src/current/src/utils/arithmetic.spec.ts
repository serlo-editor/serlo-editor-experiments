import { expect, test } from "bun:test"

import { evaluateArithmetic, isSameValue } from "./arithmetic.ts"

test.each([
  ["3,5", 3.5],
  ["−2^2", -4],
  ["2^3^2", 512],
  ["8 - 3 - 2", 3],
  ["12 : 2 · (1 + 2)", 18],
  ["2^-1", 0.5],
])("evaluates %s", (text, value) => {
  expect(evaluateArithmetic(text)).toBe(value)
})

test.each(["", "Paris", "3 Äpfel", "1 2", "(1", "1 +", "1/0", "24.12.2024"])(
  "rejects %p",
  (text) => {
    expect(evaluateArithmetic(text)).toBeUndefined()
  },
)

test("compares values despite floating point errors", () => {
  expect(isSameValue("0,3", "0,1 + 0,2")).toBe(true)
  expect(isSameValue("1/3", "0,333")).toBe(false)
  expect(isSameValue("Paris", "Paris")).toBe(false)
})
