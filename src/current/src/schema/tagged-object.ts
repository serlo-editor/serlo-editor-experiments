import { isObject } from "@editor/utils"

import { literal, model, rejectReservedFields } from "./model.ts"
import type { ObjectSnapshot, ObjectFields, ObjectMembers } from "./object.ts"
import type { Schema, StoredValue } from "./types.ts"

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly type: Type
} & ObjectSnapshot<Fields>

export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = ObjectMembers<Fields> & StoredValue<TaggedSnapshot<Type, Fields>> & { readonly type: Type }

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
  return isObject(value) && value.type === definition.type
}

export function taggedObject<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
}: {
  type: Type
  fields: Fields & { type?: never; snapshot?: never }
}): TaggedObjectDefinition<Type, Fields> {
  rejectReservedFields(fields, "type", "snapshot")
  const storage = model({ ...fields, type: literal(type) }) as Schema<
    TaggedSnapshot<Type, Fields>,
    StoredTaggedObject<Type, Fields>,
    "map"
  >
  return {
    ...storage,
    type,
    is: (value): value is StoredTaggedObject<Type, Fields> => value.type === type,
  }
}
