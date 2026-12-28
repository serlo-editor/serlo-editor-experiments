import { isObject } from "@editor/utils"

import { atPath } from "./snapshot-error.ts"
import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export type StoredObject<Schemas extends ObjectFields> = StoredValue<ObjectSnapshot<Schemas>> & {
  readonly [Key in keyof Schemas]: StoredValueOf<Schemas[Key]>
}

export type ObjectFields = Readonly<Record<string, AnySchema>>

export type ObjectSnapshot<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: SnapshotOf<Schemas[Key]>
}

export function object<Schemas extends ObjectFields>(
  schemas: Schemas & { snapshot?: never },
): Schema<ObjectSnapshot<Schemas>, StoredObject<Schemas>> {
  return {
    defaultValue() {
      return Object.fromEntries(
        Object.entries(schemas).map(([key, schema]) => [key, schema.defaultValue()]),
      ) as ObjectSnapshot<Schemas>
    },

    create(store, snapshot) {
      if (!isObject(snapshot)) throw new TypeError("Expected object.")
      const fields = Object.fromEntries(
        Object.entries(schemas).map(([key, schema]) => {
          const value = snapshot[key as keyof typeof snapshot]
          return [key, atPath(key, () => schema.create(store, value))]
        }),
      )
      return store.map.create(fields)
    },

    bind(store, ref) {
      const child = (key: string) => {
        const childSchema = schemas[key]
        // TODO: Test this case
        if (childSchema === undefined) throw new TypeError(`Unknown field: ${key}.`)
        const childRef = store.map.getField(ref, key)
        if (childRef === undefined) throw new TypeError(`Missing required field: ${key}.`)
        return childSchema.bind(store, childRef)
      }

      return Object.defineProperties(
        {
          snapshot() {
            return Object.fromEntries(
              Object.keys(schemas).map((key) => [key, toSnapshot(child(key))]),
            ) as ObjectSnapshot<Schemas>
          },
        },
        // Non-enumerable getters avoid reading removed fields during React prop inspection.
        Object.fromEntries(Object.keys(schemas).map((key) => [key, { get: () => child(key) }])),
      ) as StoredObject<Schemas>
    },
  }
}
