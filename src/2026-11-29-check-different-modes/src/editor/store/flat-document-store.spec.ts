import { expect, test } from "bun:test"

import { FlatDocumentStore } from "./flat-document-store.ts"

test("rejects a root reference from another flat store without replacing the current root", () => {
  const first = new FlatDocumentStore()
  const second = new FlatDocumentStore()
  const foreignRef = first.cell.create("Foreign")
  const localRef = second.root.getOrCreate(() => second.cell.create("Local"))

  expect(() => second.transact((write) => write.root.save(foreignRef))).toThrow(Error)
  expect(
    second.root.getOrCreate(() => {
      throw new Error("The original root was lost")
    }),
  ).toBe(localRef)
})
