import type { DocumentStore, Ref } from "@editor/store"

import type { AnySchema, Schema, SnapshotOf, StoredValueOf } from "./types.ts"

/** When multiple variants match, the first declared variant is selected. */
export function union<const Definitions extends readonly [AnySchema, ...AnySchema[]]>(
  definitions: Definitions,
): Schema<SnapshotOf<Definitions[number]>, StoredValueOf<Definitions[number]>> & {
  [Symbol.hasInstance](value: unknown): value is StoredValueOf<Definitions[number]>
} {
  return class {
    static isSnapshot(value: unknown): value is SnapshotOf<Definitions[number]> {
      return definitions.some((definition) => definition.isSnapshot(value))
    }

    static matchesStored(store: DocumentStore, ref: Ref) {
      return definitions.some((definition) => definition.matchesStored(store, ref))
    }

    static [Symbol.hasInstance](value: unknown): value is StoredValueOf<Definitions[number]> {
      return definitions.some(
        (definition) =>
          typeof definition === "function" &&
          Function.prototype[Symbol.hasInstance].call(definition, value),
      )
    }

    static defaultValue() {
      return definitions[0].defaultValue()
    }

    static create(store: DocumentStore, snapshot: SnapshotOf<Definitions[number]>) {
      const definition = definitions.find((item) => item.isSnapshot(snapshot))
      if (!definition) throw new TypeError("No union variant matches the snapshot.")
      return definition.create(store, snapshot)
    }

    static bind(store: DocumentStore, ref: Ref) {
      const definition = definitions.find((item) => item.matchesStored(store, ref))
      if (!definition) throw new TypeError("No union variant matches the stored value.")
      return definition.bind(store, ref)
    }
  }
}
