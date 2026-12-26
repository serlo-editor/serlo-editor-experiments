import { isObject } from "@editor/utils"

import {
  bindFields,
  createFields,
  defaultFields,
  installFieldGetters,
  readMapCell,
  rejectReservedFields,
  snapshotFields,
} from "./map-fields.ts"
import type { ObjectSnapshot, ObjectFields, StoredFields } from "./object.ts"
import type { Schema } from "./types.ts"

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly type: Type
} & ObjectSnapshot<Fields>

export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = StoredFields<Fields> & { readonly type: Type; snapshot(): TaggedSnapshot<Type, Fields> }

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
  fields: declaredFields,
}: {
  type: Type
  fields: Fields & { type?: never; snapshot?: never }
}): TaggedObjectDefinition<Type, Fields> {
  if (typeof type !== "string" || type.length === 0) throw new TypeError("Expected object type.")

  rejectReservedFields(declaredFields, ["snapshot", "type"])
  const fields: Fields = declaredFields

  return {
    type,
    is: (value): value is StoredTaggedObject<Type, Fields> => value.type === type,
    defaultValue: () => ({ ...defaultFields(fields), type }),

    create(store, snapshot) {
      requireTag(type, isObject(snapshot) && Object.hasOwn(snapshot, "type") && snapshot.type)
      return store.map.create({
        ...createFields(store, fields, snapshot),
        type: store.cell.create(type),
      })
    },
    bind(store, ref) {
      requireTag(type, readMapCell(store, ref, "type"))
      const read = bindFields(store, ref, fields)
      return installFieldGetters(
        {
          get type() {
            return type
          },
          snapshot: () => ({ ...snapshotFields(fields, read), type }),
        },
        fields,
        read,
      )
    },
  }
}

export function requireTag(type: string, actual: unknown) {
  if (actual !== type) throw new TypeError(`Expected object type: ${type}.`)
}
