import { expect, test } from "bun:test"

import { FlatDocumentStore } from "@editor/store"

import { openRoot } from "./open-root.ts"
import type { AnySchema, SnapshotOf } from "./types.ts"

export function testSchemaInstance<Definition extends AnySchema & Function>(
  name: string,
  schema: Definition,
  snapshot: SnapshotOf<Definition>,
  otherSchema?: Function,
) {
  test(`${name} binds a value to its schema class`, () => {
    const value: unknown = openRoot(new FlatDocumentStore(), schema, snapshot)
    if (typeof value !== "object" || value === null) throw new TypeError("Expected a handler.")

    expect(value instanceof schema).toBe(true)
    expect(value.constructor).toBe(schema)
    if (otherSchema) expect(value instanceof otherSchema).toBe(false)
  })
}
