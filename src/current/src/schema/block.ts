import type { DocumentStore, Ref } from "@editor/store"
import { isObject } from "@editor/utils"
import type { ReactNode } from "react"

import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import { identifier } from "./primitives.ts"
import { taggedObject, type StoredTaggedObject, type TaggedSnapshot } from "./tagged-object.ts"
import type { Schema } from "./types.ts"

/** Object schema with immutable identity, discriminator, and local renderer metadata. */
export function block<const Type extends string, Fields extends ObjectFields>({
  type,
  fields,
  render,
}: {
  type: Type
  fields: Fields & { id?: never; type?: never; snapshot?: never }
  render: BlockDefinition<Type, Fields>["render"]
}) {
  if (type.length === 0) throw new TypeError("Expected block type.")
  for (const key of ["id", "type", "definition"]) {
    if (Object.hasOwn(fields, key)) throw new TypeError(`Reserved block field: ${key}.`)
  }

  const id = identifier()
  const Base = taggedObject<Type, Fields & { id: typeof id }>({ type, fields: { ...fields, id } })

  return class extends Base {
    static readonly fields: Fields = fields
    static readonly render: BlockDefinition<Type, Fields>["render"] = render

    static override is(value: StoredBlock<string, {}>): value is StoredBlock<Type, Fields> {
      return super.is(value)
    }

    static override defaultValue() {
      return structuredClone(super.defaultValue())
    }

    /** Builds a detached snapshot with fresh identity; create(store, snapshot) preserves IDs. */
    static createSnapshot(content: ObjectSnapshot<Fields>): BlockSnapshot<Type, Fields> {
      return { ...structuredClone(content), id: id.defaultValue(), type }
    }

    static override create(store: DocumentStore, snapshot: BlockSnapshot<Type, Fields>) {
      if (!isObject(snapshot)) throw new TypeError("Expected block snapshot.")
      if (!Object.hasOwn(snapshot, "id")) throw new TypeError("Expected block ID.")
      if (!Object.hasOwn(snapshot, "type")) throw new TypeError(`Expected block type: ${type}.`)
      return super.create(store, snapshot)
    }

    static override bind(store: DocumentStore, ref: Ref): StoredBlock<Type, Fields> {
      const value = Object.assign(super.bind(store, ref), { definition: this })
      // Validate identity on bind without forcing reads of the content fields.
      void value.id
      void value.type
      return value
    }
  }
}

type BlockFields<Fields extends ObjectFields> = Fields & { id: ReturnType<typeof identifier> }

export type BlockSnapshot<Type extends string, Fields extends ObjectFields> = TaggedSnapshot<
  Type,
  BlockFields<Fields>
>

export type StoredBlock<
  Type extends string,
  Fields extends ObjectFields,
  Definition extends BlockDefinition<Type, Fields> = BlockDefinition<Type, Fields>,
> = StoredTaggedObject<Type, BlockFields<Fields>> & { readonly definition: Definition }

export interface BlockDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
> extends Schema<BlockSnapshot<Type, Fields>, StoredBlock<Type, Fields>> {
  readonly type: Type
  readonly fields: Fields
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredBlock<string, {}>): value is StoredBlock<Type, Fields>
  createSnapshot(fields: ObjectSnapshot<Fields>): BlockSnapshot<Type, Fields>
  render(props: { value: StoredBlock<Type, Fields>; review?: boolean | undefined }): ReactNode
}
