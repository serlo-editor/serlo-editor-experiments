import { model } from "./model.ts"
import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"

export type ObjectMembers<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: StoredValueOf<Schemas[Key]>
}

export type StoredObject<Schemas extends ObjectFields> = ObjectMembers<Schemas> &
  StoredValue<ObjectSnapshot<Schemas>>

export type ObjectFields = Readonly<Record<string, AnySchema>>

export type ObjectSnapshot<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: SnapshotOf<Schemas[Key]>
}

export function object<Schemas extends ObjectFields>(
  schemas: Schemas & { snapshot?: never },
): Schema<ObjectSnapshot<Schemas>, StoredObject<Schemas>, "map"> {
  return model<Schemas>(schemas) as Schema<ObjectSnapshot<Schemas>, StoredObject<Schemas>, "map">
}
