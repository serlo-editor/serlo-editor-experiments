import type { DocumentStore, Ref } from "@editor/store"

import type { TaggedObjectDefinition } from "./tagged-object.ts"
import type { Schema, SnapshotOf, StoredValueOf } from "./types.ts"

export function discriminatedUnion<
  const Definitions extends readonly [TaggedObjectDefinition, ...TaggedObjectDefinition[]],
>(
  definitions: Definitions,
): Schema<SnapshotOf<Definitions[number]>, StoredValueOf<Definitions[number]>> & {
  [Symbol.hasInstance](value: unknown): value is StoredValueOf<Definitions[number]>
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

  return class {
    static [Symbol.hasInstance](value: unknown): value is StoredValueOf<Definitions[number]> {
      return definitions.some((definition) =>
        Function.prototype[Symbol.hasInstance].call(definition, value),
      )
    }

    static defaultValue() {
      return firstDefinition.defaultValue() as SnapshotOf<Definitions[number]>
    }

    static create(store: DocumentStore, snapshot: SnapshotOf<Definitions[number]>) {
      return select(snapshot.type).create(store, snapshot)
    }
    static bind(store: DocumentStore, ref: Ref) {
      const typeRef = store.map.getField(ref, "type")
      const type = typeRef === undefined ? undefined : store.cell.get(typeRef)
      if (typeof type !== "string") throw new TypeError("Expected child type.")
      // TODO: try to avoid type cast here
      return select(type).bind(store, ref) as StoredValueOf<Definitions[number]>
    }
  }
}
