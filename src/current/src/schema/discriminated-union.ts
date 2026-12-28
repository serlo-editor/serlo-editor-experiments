import { isObject } from "@editor/utils"

import type { StoredTaggedObject, TaggedObjectDefinition } from "./tagged-object.ts"
import type { Schema, SnapshotOf, StoredValueOf } from "./types.ts"

export function discriminatedUnion<
  const Definitions extends readonly [TaggedObjectDefinition, ...TaggedObjectDefinition[]],
>(
  definitions: Definitions,
): Schema<SnapshotOf<Definitions[number]>, StoredValueOf<Definitions[number]>> & {
  /** Narrows within a family whose tags uniquely identify their variants, not across families. */
  is(value: StoredTaggedObject): value is StoredValueOf<Definitions[number]>
} {
  const firstDefinition = definitions[0]

  const byType = new Map<string, Definitions[number]>()
  for (const definition of definitions) {
    if (byType.has(definition.type)) throw new TypeError(`Duplicate type: ${definition.type}.`)
    byType.set(definition.type, definition)
  }

  const select = (type: string): Definitions[number] => {
    const definition = byType.get(type)
    if (!definition) throw new TypeError(`Unknown child type: ${type}.`)
    return definition
  }

  return {
    is: (value): value is StoredValueOf<Definitions[number]> => byType.has(value.type),
    defaultValue: () => firstDefinition.defaultValue() as SnapshotOf<Definitions[number]>,

    create(store, snapshot) {
      if (!isObject(snapshot)) throw new TypeError("Expected object.")
      return select(snapshot.type).create(store, snapshot)
    },
    bind(store, ref) {
      const typeRef = store.map.getField(ref, "type")
      const type = typeRef === undefined ? undefined : store.cell.get(typeRef)
      if (typeof type !== "string") throw new TypeError("Expected child type.")
      // TODO: try to avoid type cast here
      return select(type).bind(store, ref) as StoredValueOf<Definitions[number]>
    },
  }
}
