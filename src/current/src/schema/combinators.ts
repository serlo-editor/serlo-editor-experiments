import type { JSONValue } from "@editor/utils"

import type { AnySchema, Schema, StoredValue } from "./types.ts"

export function immutable<Snapshot extends JSONValue>(
  schema: Schema<Snapshot, StoredValue<Snapshot>>,
): Schema<Snapshot, Snapshot> {
  return { ...schema, bind: (store, ref) => schema.bind(store, ref).snapshot() }
}

export function withMetadata<S extends AnySchema, M extends Record<string, unknown>>(
  schema: S,
  metadata: M,
): S & M {
  return Object.assign(schema, metadata)
}
