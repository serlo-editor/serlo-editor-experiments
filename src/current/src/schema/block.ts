import type { DocumentStore, NodeRefs } from "@editor/store"
import { isObject } from "@editor/utils"
import type { ReactNode } from "react"

import { object, type ObjectFields, type ObjectSnapshot, type StoredObject } from "./object.ts"
import { string } from "./primitives.ts"
import { taggedObject } from "./tagged-object.ts"
import type { Schema } from "./types.ts"

export type BlockSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly id: string
  readonly type: Type
} & ObjectSnapshot<Fields>

export type StoredBlock<
  Type extends string,
  Fields extends ObjectFields,
  Definition extends BlockDefinition<Type, Fields> = BlockDefinition<Type, Fields>,
> = Omit<StoredObject<Fields>, "snapshot"> & {
  readonly id: string
  readonly type: Type
  readonly definition: Definition
  snapshot(): BlockSnapshot<Type, Fields>
}

export interface BlockDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
> extends Schema<BlockSnapshot<Type, Fields>, StoredBlock<Type, Fields>, "map"> {
  readonly type: Type
  readonly fields: Fields
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredBlock<string, {}>): value is StoredBlock<Type, Fields, this>
  /** Bind as a method so the stored value retains this definition. */
  bind<Refs extends NodeRefs>(
    this: this,
    store: DocumentStore<Refs>,
    ref: Refs["map"],
  ): StoredBlock<Type, Fields, this>
  /** Builds a detached snapshot with fresh identity; create(store, snapshot) preserves IDs. */
  createSnapshot(fields: ObjectSnapshot<Fields>): BlockSnapshot<Type, Fields>
  render(props: { value: StoredBlock<Type, Fields>; review?: boolean | undefined }): ReactNode
}

/** Object schema with immutable identity, discriminator, and local renderer metadata. */
export function block<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
  render,
}: {
  type: Type
  fields: Fields & { id?: never; type?: never; snapshot?: never }
  render: BlockDefinition<Type, Fields>["render"]
}): BlockDefinition<Type, Fields> {
  if (type.length === 0) throw new TypeError("Expected block type.")
  for (const key of ["id", "type", "definition"]) {
    if (Object.hasOwn(fields, key)) throw new TypeError(`Reserved block field: ${key}.`)
  }

  const contentSchema = object<Fields>(fields)
  const storageSchema = taggedObject<Type, Fields>({ type, fields: { ...fields, id: string() } })
  const definition: BlockDefinition<Type, Fields> = {
    type,
    fields,
    render,
    is(value): value is StoredBlock<Type, Fields, typeof definition> {
      return storageSchema.is(value)
    },

    defaultValue() {
      return definition.createSnapshot(contentSchema.defaultValue())
    },

    createSnapshot(content) {
      return { ...structuredClone(content), id: crypto.randomUUID(), type }
    },

    create(store, snapshot) {
      if (!isObject(snapshot)) throw new TypeError("Expected block snapshot.")
      if (!Object.hasOwn(snapshot, "id") || typeof snapshot.id !== "string" || !snapshot.id) {
        throw new TypeError("Expected block ID.")
      }
      if (!Object.hasOwn(snapshot, "type") || snapshot.type !== type) {
        throw new TypeError(`Expected block type: ${type}.`)
      }
      return storageSchema.create(store, snapshot)
    },

    bind(store, ref) {
      const idRef = store.map.getField(ref, "id")
      const id = idRef === undefined ? undefined : store.cell.get(idRef)
      if (typeof id !== "string" || !id) throw new TypeError("Expected block ID.")
      const tagged = storageSchema.bind(store, ref)
      const content = contentSchema.bind(store, ref)
      const snapshot = content.snapshot
      return Object.assign(content, {
        id,
        type: tagged.type,
        definition: this,
        snapshot: () => ({ id, type: tagged.type, ...snapshot() }),
      })
    },
  }
  return definition
}
