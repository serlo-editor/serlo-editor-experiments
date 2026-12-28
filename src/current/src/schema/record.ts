import { isObject } from "@editor/utils"

import { atPath } from "./snapshot-error.ts"
import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export interface StoredRecord<ChildSchema extends AnySchema> extends StoredValue<
  Readonly<Record<string, SnapshotOf<ChildSchema>>>
> {
  get(key: string): StoredValueOf<ChildSchema> | undefined
  /** Replaces the child reference; previously bound children may become invalid. */
  set(key: string, snapshot: SnapshotOf<ChildSchema>): void
  remove(key: string): void
}

export function record<ChildSchema extends AnySchema>(
  childSchema: ChildSchema,
): Schema<Readonly<Record<string, SnapshotOf<ChildSchema>>>, StoredRecord<ChildSchema>> {
  return {
    defaultValue: () => ({}),

    create(store, snapshots) {
      if (!isObject(snapshots)) throw new TypeError("Expected object.")
      const refs = Object.fromEntries(
        Object.entries(snapshots).map(([key, snapshot]) => {
          return [key, atPath(key, () => childSchema.create(store, snapshot))]
        }),
      )
      return store.map.create(refs)
    },

    bind(store, ref) {
      return {
        get(key) {
          const current = store.map.getField(ref, key)
          return current === undefined ? undefined : childSchema.bind(store, current)
        },

        set(key, snapshot) {
          store.transact(() => {
            const childRef = childSchema.create(store, snapshot)
            store.map.set(ref, key, childRef)
          })
        },

        remove(key) {
          store.transact(() => store.map.remove(ref, key))
        },

        snapshot() {
          return Object.fromEntries(
            Object.entries(store.map.get(ref)).map(([key, childRef]) => [
              key,
              toSnapshot(childSchema.bind(store, childRef)),
            ]),
          )
        },
      }
    },
  }
}
