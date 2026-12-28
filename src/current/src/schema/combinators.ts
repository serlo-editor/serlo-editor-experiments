import type { JSONValue } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function immutable<Snapshot extends JSONValue>(
  schema: Schema<Snapshot, StoredValue<Snapshot>>,
): Schema<Snapshot, Snapshot> {
  return { ...schema, bind: (store, ref) => schema.bind(store, ref).snapshot() }
}

export function extend<
  Snapshot extends JSONValue,
  Stored extends StoredValue<Snapshot>,
  Extra extends object,
>(schema: Schema<Snapshot, Stored>, extra: Extra): Schema<Snapshot, Stored & Extra> {
  return { ...schema, bind: (store, ref) => Object.assign(schema.bind(store, ref), extra) }
}

export function mapSnapshot<
  StoredSnapshot extends JSONValue,
  Stored extends StoredValue<StoredSnapshot>,
  Snapshot extends JSONValue,
>(
  schema: Schema<StoredSnapshot, Stored>,
  mapping: {
    fromStored(snapshot: StoredSnapshot): Snapshot
    toStored(snapshot: Snapshot): NoInfer<StoredSnapshot>
  },
): Schema<Snapshot, Omit<Stored, "snapshot"> & StoredValue<Snapshot>> {
  return {
    defaultValue: () => mapping.fromStored(schema.defaultValue()),
    create: (store, snapshot) => schema.create(store, mapping.toStored(snapshot)),
    bind(store, ref) {
      const handler = schema.bind(store, ref)
      const snapshot = handler.snapshot.bind(handler)
      return Object.assign<Omit<Stored, "snapshot">, StoredValue<Snapshot>>(handler, {
        snapshot: () => mapping.fromStored(snapshot()),
      })
    },
  }
}

export function withMetadata<T extends object, M extends Record<string, unknown>>(
  target: T,
  metadata: M,
): T & M {
  return Object.assign(target, metadata)
}
