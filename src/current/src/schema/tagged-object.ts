import { isObject } from "@editor/utils"

import { object, type ObjectSnapshot, type ObjectFields, type StoredObject } from "./object.ts"
import { string } from "./primitives.ts"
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
  if (type.length === 0) throw new TypeError("Expected object type.")

  const contentSchema = object(fields)
  const storageSchema = object({ ...fields, type: string() })

  return {
    type,
    is: (value): value is StoredTaggedObject<Type, Fields> => value.type === type,
    defaultValue: () => ({ type, ...contentSchema.defaultValue() }),

    create(store, snapshot) {
      // TODO: Find a way to avoid this cast.
      return storageSchema.create(store, snapshot as SnapshotOf<typeof storageSchema>)
    },
    bind(store, ref) {
      const content = contentSchema.bind(store, ref)
      // Capture before replacing snapshot, or the tagged method would recurse.
      const snapshot = content.snapshot
      return Object.assign(content, { type, snapshot: () => ({ type, ...snapshot() }) })
    },
  }
}
