import type { DocumentStore, Ref } from "@editor/store"

import { object, type ObjectFields } from "./object.ts"
import { literal } from "./primitives.ts"
import type { AnySchema, SnapshotOf, StoredValueOf } from "./types.ts"

export function taggedObject<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
}: {
  type: Type
  fields: Fields & { type?: never; snapshot?: never }
}) {
  if (type.length === 0) throw new TypeError("Expected object type.")

  const Base = object<Fields & { type: ReturnType<typeof literal<Type>> }>({
    ...fields,
    type: literal(type),
  })

  return class extends Base {
    static readonly type = type

    static override matchesStored(store: DocumentStore, ref: Ref) {
      if (store.nodeKind(ref) !== "map") return false
      const tag = store.map.getField(ref, "type")
      return tag !== undefined && store.nodeKind(tag) === "cell" && store.cell.get(tag) === type
    }
  }
}

export type TaggedObjectDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = Pick<ReturnType<typeof taggedObject<Type, Fields>>, keyof AnySchema | "type">

export type TaggedSnapshot<Type extends string, Fields extends ObjectFields> = SnapshotOf<
  TaggedObjectDefinition<Type, Fields>
>

export type StoredTaggedObject<
  Type extends string = string,
  Fields extends ObjectFields = {},
> = StoredValueOf<TaggedObjectDefinition<Type, Fields>>
