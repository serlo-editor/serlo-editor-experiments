import type { JSONValue } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function immutable<Snapshot extends JSONValue>(
  schema: Schema<Snapshot, StoredValue<Snapshot>>,
): Schema<Snapshot, Snapshot> {
  return { ...schema, bind: (store, ref) => schema.bind(store, ref).snapshot() }
}

export function withMetadata<T extends object, M extends Record<string, unknown>>(
  target: T,
  metadata: M,
): T & M {
  return Object.assign(target, metadata)
}
