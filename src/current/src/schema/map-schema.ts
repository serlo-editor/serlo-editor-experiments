import type { DocumentStore, NodeRefs } from "@editor/store"
import { isObject } from "@editor/utils"

import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import type { BindRecipe, RecipeMethods } from "./recipe.ts"
import type { StoredValue, StoredValueOf } from "./types.ts"

export type StoredMap<Fields extends ObjectFields, Metadata extends MapMetadata = {}> = StoredValue<
  ObjectSnapshot<Fields> & Metadata
> &
  Metadata & {
    readonly [Key in keyof Fields]: StoredValueOf<Fields[Key]>
  }

type MapMetadata = Readonly<Record<string, string>>

export function mapSchema<
  Fields extends ObjectFields,
  Metadata extends MapMetadata,
  Methods extends RecipeMethods,
>(
  fields: Fields,
  bindRecipe: BindRecipe<Methods>,
  metadata: { defaults(): Metadata; read(get: (key: string) => unknown): Metadata },
) {
  const entries = Object.entries(fields)
  type Snapshot = ObjectSnapshot<Fields> & Metadata

  return {
    defaultValue(): Snapshot {
      // Each declared key receives the snapshot produced by its own schema.
      const defaults = Object.fromEntries(
        entries.map(([key, schema]) => [key, schema.defaultValue()]),
      )
      return { ...defaults, ...metadata.defaults() } as Snapshot
    },

    create<Refs extends NodeRefs>(store: DocumentStore<Refs>, snapshot: Snapshot): Refs["map"] {
      const saved = metadata.read((key) => ownValue(snapshot, key))
      return store.map.create(
        Object.fromEntries([
          ...entries.map(
            ([key, schema]) => [key, schema.create(store, ownValue(snapshot, key))] as const,
          ),
          ...Object.entries(saved).map(([key, value]) => [key, store.cell.create(value)] as const),
        ]),
      )
    },

    bind<Refs extends NodeRefs, Runtime extends object = {}>(
      store: DocumentStore<Refs>,
      ref: Refs["map"],
      runtime?: Runtime,
    ): StoredMap<Fields, Metadata> & Methods & Runtime {
      const saved = metadata.read((key) => readMapCell(store, ref, key))
      const { fields, methods } = bindRecipe((key, schema) => {
        const child = store.map.getField(ref, key)
        if (child === undefined) throw new TypeError(`Missing required field: ${key}.`)
        return schema.bind(store, child)
      })
      const snapshot = (): Snapshot => {
        const content = Object.fromEntries(fields.map(([key, read]) => [key, read().snapshot()]))
        return { ...content, ...saved } as Snapshot
      }

      // The recipe validates the getter/method names before they join the live value.
      return Object.defineProperties(
        { ...runtime, snapshot },
        Object.fromEntries([
          ...Object.entries(saved).map(
            ([key, value]) => [key, { value, enumerable: true }] as const,
          ),
          ...Object.entries(methods).map(([key, value]) => [key, { value }] as const),
          // Non-enumerable getters avoid reading removed fields during React prop inspection.
          ...fields.map(([key, read]) => [key, { get: read }] as const),
        ]),
      ) as StoredMap<Fields, Metadata> & Methods & Runtime
    },
  }
}

export function readMapCell<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  ref: Refs["map"],
  key: string,
) {
  const child = store.map.getField(ref, key)
  if (child === undefined) return undefined
  try {
    return store.cell.get(child)
  } catch (cause) {
    throw new TypeError(`Expected metadata cell: ${key}.`, { cause })
  }
}

function ownValue(snapshot: unknown, key: string) {
  return isObject(snapshot) && Object.hasOwn(snapshot, key) ? snapshot[key] : undefined
}
