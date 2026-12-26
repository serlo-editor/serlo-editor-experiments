import { isObject } from "@editor/utils"

import { mapSchema, type StoredMap } from "./map-schema.ts"
import type { ObjectSnapshot, ObjectFields } from "./object.ts"
import { fieldMapRecipe } from "./recipe.ts"
import type { Schema } from "./types.ts"

type Tag<Type extends string> = { readonly type: Type }

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = Tag<Type> &
  ObjectSnapshot<Fields>

export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = StoredMap<Fields, Tag<Type>>

export interface TaggedObjectDefinition<
  Type extends string = string,
  Fields extends ObjectFields = ObjectFields,
> extends Schema<TaggedSnapshot<Type, Fields>, StoredTaggedObject<Type, Fields>, "map"> {
  readonly type: Type
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredTaggedObject): value is StoredTaggedObject<Type, Fields>
}

export function isTaggedObject<Type extends string, Fields extends ObjectFields>(
  definition: TaggedObjectDefinition<Type, Fields>,
  value: StoredTaggedObject,
): value is StoredTaggedObject<Type, Fields> {
  return definition.is(value)
}

export function taggedObject<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
}: {
  type: Type
  fields: Fields & { type?: never; snapshot?: never }
}): TaggedObjectDefinition<Type, Fields> {
  if (typeof type !== "string" || !type) throw new TypeError("Expected object type.")

  const model = fieldMapRecipe(fields, ["snapshot", "type"])
  return {
    ...mapSchema<Fields, Tag<Type>, {}>(fields, model.bind, {
      defaults: () => ({ type }),
      read: (get) => ({ type: expectTag(get("type"), type) }),
    }),
    type,
    is: (value): value is StoredTaggedObject<Type, Fields> =>
      isObject(value) && value.type === type,
  }
}

export function expectTag<Type extends string>(value: unknown, type: Type): Type {
  if (value !== type) throw new TypeError(`Expected stored type: ${type}.`)
  return type
}
