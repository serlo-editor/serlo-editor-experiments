import type { DocumentStore, NodeKind, NodeRefs } from "@editor/store"
import { isObject, type JSONValue } from "@editor/utils"

import type { AnySchema, Schema, SnapshotOf, StoredValue, StoredValueOf } from "./types.ts"

const capturedField = Symbol("captured field")

type CapturedField<Value extends string> = {
  readonly [capturedField]: true
  defaultValue(): Value
  parse(value: unknown, key: string): Value
}

type ModelFields = Readonly<Record<string, AnySchema | CapturedField<string>>>

type ModelSnapshot<Fields extends ModelFields> = {
  readonly [Key in keyof Fields]: Fields[Key] extends CapturedField<infer Value>
    ? Value
    : SnapshotOf<Fields[Key]>
}

type ModelMembers<Fields extends ModelFields> = {
  readonly [Key in keyof Fields]: Fields[Key] extends CapturedField<infer Value>
    ? Value
    : StoredValueOf<Fields[Key]>
}

type StoredModel<Fields extends ModelFields> = ModelMembers<Fields> &
  StoredValue<ModelSnapshot<Fields>>

// A binding pairs the live property with its JSON conversion, keeping the child type
// local to its adapter instead of erasing it into a second public schema protocol.
interface FieldBinding {
  readonly property: PropertyDescriptor
  snapshot(): JSONValue
}

interface Field {
  defaultValue(): JSONValue
  prepareCreate<Refs extends NodeRefs>(
    store: DocumentStore<Refs>,
    value: JSONValue | undefined,
  ): () => Refs[NodeKind]
  bind<Refs extends NodeRefs>(store: DocumentStore<Refs>, ref: Refs["map"]): FieldBinding
}

export function model<Fields extends ModelFields>(
  fields: Fields,
): Schema<ModelSnapshot<Fields>, StoredModel<Fields>, "map"> {
  rejectReservedFields(fields, "snapshot")
  const entries = Object.entries(fields).map(([key, declaration]): [string, Field] => [
    key,
    normalizeField(key, declaration),
  ])

  return {
    defaultValue() {
      return Object.fromEntries(
        entries.map(([key, field]) => [key, field.defaultValue()]),
      ) as ModelSnapshot<Fields>
    },
    create(store, snapshot) {
      if (!isObject(snapshot)) throw new TypeError("Expected model snapshot.")
      // Preflight every captured field before creating any nodes; stores cannot roll back.
      const writes = entries.map(([key, field]) => ({
        key,
        create: field.prepareCreate(
          store,
          Object.hasOwn(snapshot, key) ? snapshot[key] : undefined,
        ),
      }))
      return store.map.create(Object.fromEntries(writes.map(({ key, create }) => [key, create()])))
    },
    bind(store, ref) {
      const bindings = entries.map(([key, field]): [string, FieldBinding] => [
        key,
        field.bind(store, ref),
      ])
      return Object.defineProperties(
        {
          snapshot() {
            return Object.fromEntries(
              bindings.map(([key, field]) => [key, field.snapshot()]),
            ) as ModelSnapshot<Fields>
          },
        },
        Object.fromEntries(bindings.map(([key, field]) => [key, field.property])),
      ) as StoredModel<Fields>
    },
  }
}

export function literal<const Value extends string>(value: Value): CapturedField<Value> {
  if (typeof value !== "string" || value.length === 0)
    throw new TypeError("Expected nonempty literal.")
  return {
    [capturedField]: true,
    defaultValue: () => value,
    parse(input, key) {
      if (input !== value) throw new TypeError(`Expected ${key} to be ${value}.`)
      return value
    },
  }
}

export function identity(): CapturedField<string> {
  return {
    [capturedField]: true,
    defaultValue: () => crypto.randomUUID(),
    parse(value, key) {
      if (typeof value !== "string" || value.length === 0)
        throw new TypeError(`Expected nonempty ${key}.`)
      return value
    },
  }
}

export function rejectReservedFields(fields: ModelFields, ...keys: string[]): void {
  for (const key of keys) {
    if (Object.hasOwn(fields, key)) throw new TypeError(`Reserved field: ${key}.`)
  }
}

function normalizeField(key: string, declaration: ModelFields[string]): Field {
  if (capturedField in declaration) {
    return {
      defaultValue: () => declaration.defaultValue(),
      prepareCreate(store, input) {
        const value = declaration.parse(input, key)
        return () => store.cell.create(value)
      },
      bind(store, ref) {
        const child = store.map.getField(ref, key)
        const value = declaration.parse(
          child === undefined ? undefined : readCell(store, child, key),
          key,
        )
        return { property: { value, enumerable: true }, snapshot: () => value }
      },
    }
  }

  return {
    defaultValue: () => declaration.defaultValue(),
    prepareCreate: (store, value) => () => declaration.create(store, value),
    bind(store, ref) {
      const read = (): StoredValue => {
        const child = store.map.getField(ref, key)
        if (child === undefined) throw new TypeError(`Missing required field: ${key}.`)
        return declaration.bind(store, child)
      }
      // Non-enumerable getters avoid reading removed fields during React prop inspection.
      return { property: { get: read }, snapshot: () => read().snapshot() }
    },
  }
}

function readCell<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  ref: Refs[NodeKind],
  key: string,
): JSONValue {
  try {
    return store.cell.get(ref)
  } catch (cause) {
    throw new TypeError(`Expected ${key} cell.`, { cause })
  }
}
