import type { DocumentStore, NodeRefs } from "@editor/store"
import type { ReactNode } from "react"

import { identity, literal, model, rejectReservedFields } from "./model.ts"
import type { ObjectFields, ObjectMembers, ObjectSnapshot } from "./object.ts"
import type { TaggedSnapshot } from "./tagged-object.ts"
import type { Schema, StoredValue } from "./types.ts"

export type BlockSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly id: string
} & TaggedSnapshot<Type, Fields>

export type StoredBlock<
  Type extends string,
  Fields extends ObjectFields,
  Definition extends BlockDefinition<Type, Fields> = BlockDefinition<Type, Fields>,
> = BlockMembers<Type, Fields> & { readonly definition: Definition }

type BlockMembers<Type extends string, Fields extends ObjectFields> = ObjectMembers<Fields> &
  StoredValue<BlockSnapshot<Type, Fields>> & { readonly id: string; readonly type: Type }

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
  rejectReservedFields(fields, "id", "type", "snapshot", "definition")
  const id = identity()
  const storage = model({ ...fields, id, type: literal(type) }) as Schema<
    BlockSnapshot<Type, Fields>,
    BlockMembers<Type, Fields>,
    "map"
  >

  return {
    ...storage,
    type,
    fields,
    render,
    is(value): value is StoredBlock<Type, Fields> {
      return value.type === type
    },
    createSnapshot(content) {
      return { ...structuredClone(content), id: id.defaultValue(), type }
    },
    bind(store, ref) {
      return Object.assign(storage.bind(store, ref), { definition: this })
    },
  }
}
