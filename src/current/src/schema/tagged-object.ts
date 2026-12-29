import { object, type ObjectSnapshot, type ObjectFields, type StoredObject } from "./object.ts"
import { literal } from "./primitives.ts"
import { assignSchemaProperties } from "./transformations.ts"
import type { Schema } from "./types.ts"

type TaggedFields<Type extends string, Fields extends ObjectFields> = Fields & {
  type: Schema<Type, Type>
}

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = ObjectSnapshot<
  TaggedFields<Type, Fields>
>

export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = StoredObject<TaggedFields<Type, Fields>>

export interface TaggedObjectDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
> extends Schema<TaggedSnapshot<Type, Fields>, StoredTaggedObject<Type, Fields>> {
  readonly type: Type
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredTaggedObject): value is StoredTaggedObject<Type, Fields>
}

export function taggedObject<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
}: {
  type: Type
  fields: Fields & { type?: never; snapshot?: never }
}): TaggedObjectDefinition<Type, Fields> {
  if (type.length === 0) throw new TypeError("Expected object type.")

  const schema = object<TaggedFields<Type, Fields>>({ ...fields, type: literal(type) })

  return assignSchemaProperties(schema, {
    type,
    is(value: StoredTaggedObject): value is StoredTaggedObject<Type, Fields> {
      return value.type === type
    },
  })
}
