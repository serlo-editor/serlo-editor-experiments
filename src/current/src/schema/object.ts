import { mapSchema, type StoredMap } from "./map-schema.ts"
import { fieldMapRecipe } from "./recipe.ts"
import type { AnySchema, Schema, SnapshotOf } from "./types.ts"

export type StoredObject<Schemas extends ObjectFields> = StoredMap<Schemas>

export type ObjectFields = Readonly<Record<string, AnySchema>>

export type ObjectSnapshot<Schemas extends ObjectFields> = {
  readonly [Key in keyof Schemas]: SnapshotOf<Schemas[Key]>
}

export function object<Schemas extends ObjectFields>(
  schemas: Schemas & { snapshot?: never },
): Schema<ObjectSnapshot<Schemas>, StoredObject<Schemas>, "map"> {
  const model = fieldMapRecipe(schemas, ["snapshot"])
  return mapSchema<Schemas, {}, {}>(schemas, model.bind, { defaults: () => ({}), read: () => ({}) })
}
