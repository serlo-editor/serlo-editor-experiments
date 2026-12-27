import { isObject } from "@editor/utils/index.ts"

import { withMetadata } from "./combinators.ts"
import { object, type ObjectSnapshot, type ObjectFields, type StoredObject } from "./object.ts"
import { literal } from "./primitives.ts"
import type { Schema, SnapshotOf } from "./types.ts"

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly type: Type
} & ObjectSnapshot<Fields>

// TODO: Can this type be simplified?
export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = Omit<StoredObject<Fields>, "snapshot"> & {
  readonly type: Type
  snapshot(): TaggedSnapshot<Type, Fields>
}

export interface TaggedObjectDefinition<
  Type extends string = string,
  Fields extends ObjectFields = ObjectFields,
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
  fields: Fields
}) {
  if (type.length === 0) throw new TypeError("Expected object type.")

  const taggedObject = object({ ...fields, type: literal(type) })
  type TaggedObject = SnapshotOf<typeof taggedObject>

  return withMetadata(taggedObject, {
    is(value: unknown): value is TaggedObject {
      return isObject(value) && "type" in value && value.type === type
    },
  })
}
