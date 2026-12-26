import type { DocumentStore, NodeRefs } from "@editor/store"
import type { ReactNode } from "react"

import { mapSchema, type StoredMap } from "./map-schema.ts"
import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import {
  bindRecipe,
  blockReserved,
  fieldMapRecipe,
  type BindRecipe,
  type RecipeMethods,
} from "./recipe.ts"
import { expectTag } from "./tagged-object.ts"
import type { Schema } from "./types.ts"

type BlockMetadata<Type extends string> = { readonly id: string; readonly type: Type }

export type BlockSnapshot<Type extends string, Fields extends ObjectFields> = BlockMetadata<Type> &
  ObjectSnapshot<Fields>

export type StoredBlock<
  Type extends string,
  Fields extends ObjectFields,
  Definition extends BlockDefinition<Type, Fields> = BlockDefinition<Type, Fields>,
> = StoredMap<Fields, BlockMetadata<Type>> & { readonly definition: Definition }

export interface BlockDefinition<
  Type extends string = string,
  Fields extends ObjectFields = {},
  Methods extends RecipeMethods = {},
> extends Schema<BlockSnapshot<Type, Fields>, StoredBlock<Type, Fields> & Methods, "map"> {
  readonly type: Type
  readonly fields: Fields
  /** Narrows values within a family whose tags uniquely identify their variants. */
  is(value: StoredBlock<string, {}>): value is StoredBlock<Type, Fields, this> & Methods
  /** Bind as a method so the stored value retains this definition. */
  bind<Refs extends NodeRefs>(
    this: this,
    store: DocumentStore<Refs>,
    ref: Refs["map"],
  ): StoredBlock<Type, Fields, this> & Methods
  /** Builds a detached snapshot with fresh identity; create(store, snapshot) preserves IDs. */
  createSnapshot(fields: ObjectSnapshot<Fields>): BlockSnapshot<Type, Fields>
  render(props: {
    value: StoredBlock<Type, Fields> & Methods
    review?: boolean | undefined
  }): ReactNode
}

export type BlockUnit<
  Type extends string,
  Fields extends ObjectFields,
  Methods extends RecipeMethods,
> = {
  readonly type: Type
  readonly fields: Fields & { id?: never; type?: never; snapshot?: never }
} & (
  | { readonly [bindRecipe]: BindRecipe<Methods> }
  | ({} extends Methods ? { readonly [bindRecipe]?: never } : never)
)

/** Object schema with immutable identity, discriminator, and local renderer metadata. */
export function block<
  const Type extends string,
  Fields extends ObjectFields,
  Methods extends RecipeMethods = {},
>(
  unit: BlockUnit<Type, Fields, Methods> & {
    render: BlockDefinition<Type, Fields, NoInfer<Methods>>["render"]
  },
): BlockDefinition<Type, Fields, Methods> {
  const { type, fields, render } = unit
  if (typeof type !== "string" || !type) throw new TypeError("Expected block type.")

  // A legacy field map is accepted only when no methods are required.
  const bind =
    unit[bindRecipe] ?? (fieldMapRecipe(fields, blockReserved).bind as BindRecipe<Methods>)
  const defaults = (): BlockMetadata<Type> => ({ id: crypto.randomUUID(), type })
  const model = mapSchema<Fields, BlockMetadata<Type>, Methods>(fields, bind, {
    defaults,
    read(get) {
      const id = get("id")
      if (typeof id !== "string" || !id) throw new TypeError("Expected block ID.")
      return { id, type: expectTag(get("type"), type) }
    },
  })

  return {
    ...model,
    type,
    fields,
    render,
    is(value): value is StoredBlock<Type, Fields, typeof this> & Methods {
      return value.type === type
    },
    createSnapshot(content) {
      return { ...structuredClone(content), ...defaults() }
    },
    bind(store, ref) {
      return model.bind(store, ref, { definition: this })
    },
  }
}
