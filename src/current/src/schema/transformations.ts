import type { DocumentStore, Ref } from "@editor/store"
import type { JSONValue } from "@editor/utils"

import type { Schema, StoredValue } from "./types.ts"

export function bindAsSnapshot<Snapshot extends JSONValue>(
  schema: Schema<Snapshot, StoredValue<Snapshot>>,
): Schema<Snapshot, Snapshot> {
  return class {
    static isSnapshot(value: unknown): value is Snapshot {
      return schema.isSnapshot(value)
    }
    static matchesStored(store: DocumentStore, ref: Ref) {
      return schema.matchesStored(store, ref)
    }
    static defaultValue() {
      return schema.defaultValue()
    }
    static create(store: DocumentStore, snapshot: Snapshot) {
      return schema.create(store, snapshot)
    }
    static bind(store: DocumentStore, ref: Ref) {
      return schema.bind(store, ref).snapshot()
    }
  }
}

export function mapSnapshot<
  StoredSnapshot extends JSONValue,
  Stored extends StoredValue<StoredSnapshot>,
  Snapshot extends JSONValue,
>(
  schema: Schema<StoredSnapshot, Stored> & { prototype: object },
  mapping: {
    isSnapshot(value: unknown): value is Snapshot
    fromStored(snapshot: StoredSnapshot): Snapshot
    toStored(snapshot: Snapshot): NoInfer<StoredSnapshot>
  },
) {
  class Mapped {
    static isSnapshot = mapping.isSnapshot
    static matchesStored(store: DocumentStore, ref: Ref) {
      return schema.matchesStored(store, ref)
    }
    static defaultValue() {
      return mapping.fromStored(schema.defaultValue())
    }
    static create(store: DocumentStore, snapshot: Snapshot) {
      return schema.create(store, mapping.toStored(snapshot))
    }
    static bind(store: DocumentStore, ref: Ref): Omit<Stored, "snapshot"> & StoredValue<Snapshot> {
      const handler = schema.bind(store, ref)
      const snapshot = handler.snapshot.bind(handler)
      Object.setPrototypeOf(handler, Mapped.prototype)
      return Object.assign<Omit<Stored, "snapshot">, StoredValue<Snapshot>>(handler, {
        snapshot: () => mapping.fromStored(snapshot()),
      })
    }
  }
  Object.setPrototypeOf(Mapped.prototype, schema.prototype)
  return Mapped
}
