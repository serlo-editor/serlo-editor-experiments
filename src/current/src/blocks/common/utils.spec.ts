import { expect, test } from "bun:test"

import { copyWithFreshId } from "./utils.ts"

test("copies a snapshot with a fresh ID without changing nested identities", () => {
  const original = { id: "original", child: { id: "child" }, text: "Answer" }

  const first = copyWithFreshId(original)
  const second = copyWithFreshId(original)

  expect(first).toEqual({ id: first.id, child: { id: "child" }, text: "Answer" })
  expect(original.id).toBe("original")
  expect(first.id).not.toBe("")
  expect(second.id).not.toBe("")
  expect(new Set([original.id, first.id, second.id]).size).toBe(3)
})
