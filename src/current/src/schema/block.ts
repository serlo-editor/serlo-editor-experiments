import type { DocumentStore, NodeRefs } from "@editor/store"
import { isObject } from "@editor/utils"
import type { ReactNode } from "react"

import {
  BlockModel,
  validateBlockModel,
  type BlockModelAPI,
  type BlockModelClass,
} from "./block-model.ts"
import { bindFields, createFields, defaultFields, readMapCell } from "./map-fields.ts"
import type { ObjectFields, ObjectSnapshot, StoredFields } from "./object.ts"
import { requireTag } from "./tagged-object.ts"
import type { Schema } from "./types.ts"

export type BlockSnapshot<Type extends string, Fields extends ObjectFields> = {
  readonly id: string
  readonly type: Type
} & ObjectSnapshot<Fields>

export type StoredBlock<
  Type extends string,
  Fields extends ObjectFields,
  Definition extends BlockDefinition<Type, Fields> = BlockDefinition<Type, Fields>,
> = StoredFields<Fields> & {
  readonly id: string
  readonly type: Type
  readonly definition: Definition
  snapshot(): BlockSnapshot<Type, Fields>
}

type BlockRenderProps<Value> = { value: Value; review?: boolean | undefined }

export interface BlockDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
  API = {},
> extends Schema<BlockSnapshot<Type, Fields>, StoredBlock<Type, Fields> & API, "map"> {
  readonly type: Type
  readonly fields: Fields
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredBlock<string, {}>): value is StoredBlock<Type, Fields, this> & API
  /** Bind as a method so the stored value retains this definition. */
  bind<Refs extends NodeRefs>(
    this: this,
    store: DocumentStore<Refs>,
    ref: Refs["map"],
  ): StoredBlock<Type, Fields, this> & API
  /** Builds a detached snapshot with fresh identity; create(store, snapshot) preserves IDs. */
  createSnapshot(fields: ObjectSnapshot<Fields>): BlockSnapshot<Type, Fields>
  render(props: BlockRenderProps<StoredBlock<Type, Fields, this> & API>): ReactNode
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
  return blockFromModel<Type, Fields, {}>(BlockModel(type, fields), render)
}

/** Adapt a live model class to a block schema and its stable renderer. */
export function blockFromModel<Type extends string, Fields extends ObjectFields, Instance>(
  Model: BlockModelClass<Type, Fields, Instance>,
  render: BlockDefinition<Type, Fields, BlockModelAPI<Type, Fields, Instance>>["render"],
): BlockDefinition<Type, Fields, BlockModelAPI<Type, Fields, Instance>> {
  type API = BlockModelAPI<Type, Fields, Instance>
  validateBlockModel(Model)
  const { type, fields } = Model
  const definition: BlockDefinition<Type, Fields, API> = {
    type,
    fields,
    render,
    is(value): value is StoredBlock<Type, Fields, typeof definition> & API {
      return value.type === type
    },
    defaultValue() {
      return definition.createSnapshot(defaultFields(fields))
    },
    createSnapshot(content) {
      return { ...structuredClone(content), id: crypto.randomUUID(), type }
    },
    create(store, snapshot) {
      if (!isObject(snapshot)) throw new TypeError("Expected block snapshot.")
      const id = requireId(Object.hasOwn(snapshot, "id") && snapshot.id)
      requireTag(type, Object.hasOwn(snapshot, "type") && snapshot.type)
      return store.map.create({
        ...createFields(store, fields, snapshot),
        id: store.cell.create(id),
        type: store.cell.create(type),
      })
    },
    bind(store, ref) {
      const id = requireId(readMapCell(store, ref, "id"))
      requireTag(type, readMapCell(store, ref, "type"))
      const read = bindFields(store, ref, fields)
      // The constructor exposes the exact receiver as definition, including decorations.
      return new Model({ definition: this, id, read }) as StoredBlock<Type, Fields, typeof this> &
        API
    },
  }
  return definition
}

function requireId(id: unknown): string {
  if (typeof id !== "string" || id.length === 0) throw new TypeError("Expected block ID.")
  return id
}
