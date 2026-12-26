import { expect, test } from "bun:test"

import { FlatDocumentStore } from "./flat-document-store.ts"

test("rejects a root reference from another flat store", () => {
  const first = new FlatDocumentStore()
  const second = new FlatDocumentStore()
  const foreignRef = first.cell.create("Foreign")
  const localRef = second.cell.create("Local")

  expect(() => second.root.getOrCreate(() => foreignRef)).toThrow(Error)
  expect(second.root.getOrCreate(() => localRef)).toBe(localRef)
})
