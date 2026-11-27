import { expect, test } from "bun:test"

import { FlatNodeStore } from "./flat.ts"

test("FlatNodeStore accepts its own references and rejects references from another store", () => {
  const first = new FlatNodeStore()
  const second = new FlatNodeStore()
  const foreignRef = first.cell.create("Foreign")
  const localRef = second.cell.create("Local")

  expect(second.transact((write) => write.root.save(localRef))).toBe(localRef)
  expect(() => second.transact((write) => write.root.save(foreignRef))).toThrow(Error)
  expect(second.root.getOrCreate(() => second.cell.create("Unused"))).toBe(localRef)
})
