import type { DocumentStore, NodeKind, NodeRefs } from "@editor/store"
import type { JSONValue } from "@editor/utils"

import type { ObjectFields, ObjectSnapshot, StoredFields } from "./object.ts"
import type { StoredValue } from "./types.ts"

export function defaultFields<Fields extends ObjectFields>(fields: Fields): ObjectSnapshot<Fields> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, schema]) => [key, schema.defaultValue()]),
  ) as ObjectSnapshot<Fields>
}

export function createFields<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  fields: ObjectFields,
  snapshot: Readonly<Record<string, JSONValue>>,
): Record<string, Refs[NodeKind]> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, schema]) => [key, schema.create(store, snapshot[key])]),
  )
}

export function bindFields<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  ref: Refs["map"],
  fields: ObjectFields,
): ReadField {
  return (key) => {
    const schema = fields[key]
    if (schema === undefined) throw new TypeError(`Unknown field: ${key}.`)
    const childRef = store.map.getField(ref, key)
    if (childRef === undefined) throw new TypeError(`Missing required field: ${key}.`)
    return schema.bind(store, childRef)
  }
}

type ReadField = (key: string) => StoredValue

export function installFieldGetters<Target extends object, Fields extends ObjectFields>(
  target: Target,
  fields: Fields,
  read: ReadField,
): Target & StoredFields<Fields> {
  // Non-enumerable getters avoid reading removed fields during React prop inspection.
  return Object.defineProperties(
    target,
    Object.fromEntries(Object.keys(fields).map((key) => [key, { get: () => read(key) }])),
  ) as Target & StoredFields<Fields>
}

export function snapshotFields<Fields extends ObjectFields>(
  fields: Fields,
  read: ReadField,
): ObjectSnapshot<Fields> {
  return Object.fromEntries(
    Object.keys(fields).map((key) => [key, read(key).snapshot()]),
  ) as ObjectSnapshot<Fields>
}

export function rejectReservedFields(fields: ObjectFields, reserved: readonly string[]) {
  for (const key of reserved) {
    if (Object.hasOwn(fields, key)) throw new TypeError(`Reserved field: ${key}.`)
  }
}

export function readMapCell<Refs extends NodeRefs>(
  store: DocumentStore<Refs>,
  ref: Refs["map"],
  key: string,
): JSONValue | undefined {
  const child = store.map.getField(ref, key)
  if (child === undefined) return undefined
  try {
    return store.cell.get(child)
  } catch (cause) {
    throw new TypeError(`Expected a metadata cell: ${key}.`, { cause })
  }
}
