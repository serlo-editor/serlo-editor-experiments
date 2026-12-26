import {
  bindFields,
  createFields,
  defaultFields,
  installFieldGetters,
  rejectReservedFields,
  snapshotFields,
} from "./map-fields.ts"
import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"

export type StoredObject<Schemas extends ObjectFields> = StoredValue<ObjectSnapshot<Schemas>> &
  StoredFields<Schemas>

export type StoredFields<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: StoredValueOf<Schemas[Key]>
}

export type ObjectFields = Readonly<Record<string, AnySchema>>

export type ObjectSnapshot<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: SnapshotOf<Schemas[Key]>
}

export function object<Schemas extends ObjectFields>(
  schemas: Schemas & { snapshot?: never },
): Schema<ObjectSnapshot<Schemas>, StoredObject<Schemas>, "map"> {
  rejectReservedFields(schemas, ["snapshot"])
  const fields: Schemas = schemas
  return {
    defaultValue: () => defaultFields(fields),
    create: (store, snapshot) => store.map.create(createFields(store, fields, snapshot)),
    bind(store, ref) {
      const read = bindFields(store, ref, fields)
      return installFieldGetters({ snapshot: () => snapshotFields(fields, read) }, fields, read)
    },
  }
}
