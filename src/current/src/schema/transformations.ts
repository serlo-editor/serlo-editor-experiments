import type { JSONValue } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function bindAsSnapshot<Snapshot extends JSONValue>(
  schema: Schema<Snapshot, StoredValue<Snapshot>>,
): Schema<Snapshot, Snapshot> {
  return {
    defaultValue: () => schema.defaultValue(),
    create: (store, snapshot) => schema.create(store, snapshot),
    bind: (store, ref) => schema.bind(store, ref).snapshot(),
  }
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

export function assignSchemaProperties<
  T extends object,
  Properties extends Record<string, unknown>,
>(schema: T, properties: Properties): T & Properties {
  return Object.assign(schema, properties)
}
