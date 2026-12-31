import type { DocumentStore, Ref } from "@editor/store"
import { isObject } from "@editor/utils"

import type { AnySchema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"
import { toSnapshot } from "./utils.ts"

export function object<Fields extends ObjectFields>(fields: Fields & { snapshot?: never }) {
  if (Object.hasOwn(fields, "constructor"))
    throw new TypeError("Reserved object field: constructor.")

  return class {
    static isSnapshot(value: unknown): value is ObjectSnapshot<Fields> {
      return (
        isObject(value) &&
        Object.entries(fields).every(
          ([key, schema]) => Object.hasOwn(value, key) && schema.isSnapshot(value[key]),
        )
      )
    }

    static matchesStored(store: DocumentStore, ref: Ref) {
      if (store.nodeKind(ref) !== "map") return false
      return Object.entries(fields).every(([key, schema]) => {
        const child = store.map.getField(ref, key)
        return child !== undefined && schema.matchesStored(store, child)
      })
    }

    static [Symbol.hasInstance](value: unknown): value is StoredObject<Fields> {
      return Function.prototype[Symbol.hasInstance].call(this, value)
    }

    static defaultValue(): ObjectSnapshot<Fields> {
      return Object.fromEntries(
        Object.entries(fields).map(([key, schema]) => [key, schema.defaultValue()]),
      ) as ObjectSnapshot<Fields>
    }

    static create(store: DocumentStore, snapshot: ObjectSnapshot<Fields>) {
      return store.map.create(
        Object.fromEntries(
          Object.entries(fields).map(([key, schema]) => [key, schema.create(store, snapshot[key])]),
        ),
      )
    }

    static bind(store: DocumentStore, ref: Ref): StoredObject<Fields> {
      // The constructor installs a getter for every declared field.
      return new this(store, ref) as StoredObject<Fields>
    }

    constructor(store: DocumentStore, ref: Ref) {
      this.#store = store
      this.#ref = ref
      // Non-enumerable getters avoid reading removed fields during React prop inspection.
      Object.defineProperties(
        this,
        Object.fromEntries(
          Object.keys(fields).map((key) => [key, { get: () => this.#child(key) }]),
        ),
      )
    }

    #store: DocumentStore
    #ref: Ref

    // A snapshot can be passed directly as a callback.
    snapshot = (): ObjectSnapshot<Fields> => {
      return Object.fromEntries(
        Object.keys(fields).map((key) => [key, toSnapshot(this.#child(key))]),
      ) as ObjectSnapshot<Fields>
    }

    #child(key: string) {
      const schema = fields[key]
      if (schema === undefined) throw new TypeError(`Unknown field: ${key}.`)
      const childRef = this.#store.map.getField(this.#ref, key)
      if (childRef === undefined) throw new TypeError(`Missing required field: ${key}.`)
      return schema.bind(this.#store, childRef)
    }
  }
}

export type ObjectFields = Readonly<Record<string, AnySchema>>

export type ObjectSnapshot<Fields extends ObjectFields> = {
  readonly [Key in keyof Fields]: SnapshotOf<Fields[Key]>
}

export type StoredObject<Fields extends ObjectFields> = StoredValue<ObjectSnapshot<Fields>> & {
  readonly [Key in keyof Fields]: StoredValueOf<Fields[Key]>
}
