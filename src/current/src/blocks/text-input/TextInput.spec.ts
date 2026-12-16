import { describe, expect, test } from "bun:test"

import { evaluateTextAnswer, normalizeTextAnswer } from "./TextInput.tsx"

describe("text input grading", () => {
  test("accepts either variant without case or surrounding and repeated whitespace", () => {
    expect(evaluateTextAnswer("  SAN   JOSÉ  ", ["San José", "San Jose"])).toBe(true)
    expect(evaluateTextAnswer("san\t jose", ["San José", "San Jose"])).toBe(true)
  })

  test("rejects an incorrect response", () => {
    expect(evaluateTextAnswer("San Juan", ["San José", "San Jose"])).toBe(false)
  })

  test("blank draft keys never accept a blank response", () => {
    expect(evaluateTextAnswer(" \n ", ["", "  "])).toBe(false)
    expect(evaluateTextAnswer("San José", ["", " \t "])).toBe(false)
    expect(evaluateTextAnswer("San José", ["", "San José"])).toBe(true)
    expect(normalizeTextAnswer("  A\n  B  ")).toBe("a b")
  })
})
