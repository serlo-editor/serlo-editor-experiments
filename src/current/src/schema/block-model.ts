import type { BlockDefinition, StoredBlock } from "./block.ts"
import { installFieldGetters, rejectReservedFields, snapshotFields } from "./map-fields.ts"
import type { ObjectFields } from "./object.ts"
import type { StoredValue } from "./types.ts"

const modelBase = Symbol("block model base")
const reserved = ["id", "type", "definition", "snapshot"]

type Binding<Type extends string, Fields extends ObjectFields> = {
  readonly definition: BlockDefinition<Type, Fields>
  readonly id: string
  readonly read: (key: string) => StoredValue
}

export interface BlockModelClass<Type extends string, Fields extends ObjectFields, API = {}> {
  readonly type: Type
  readonly fields: Fields
  readonly [modelBase]: { readonly prototype: object; readonly type: Type; readonly fields: Fields }
  new (binding: Binding<Type, Fields>): StoredBlock<Type, Fields> & API
}

export type BlockModelAPI<Type extends string, Fields extends ObjectFields, Instance> = Omit<
  Instance,
  keyof StoredBlock<Type, Fields>
>

/** Extend with methods or computed getters, not constructors or per-instance state. */
export function BlockModel<const Type extends string, Fields extends ObjectFields>(
  type: Type,
  fields: Fields,
): BlockModelClass<Type, Fields> {
  if (typeof type !== "string" || type.length === 0) throw new TypeError("Expected block type.")
  rejectReservedFields(fields, reserved)

  class Model {
    static readonly type = type
    static readonly fields = fields
    static readonly [modelBase] = { prototype: Model.prototype, type, fields }

    constructor({ definition, id, read }: Binding<Type, Fields>) {
      Object.defineProperties(this, {
        id: { value: id, enumerable: true },
        type: { value: type, enumerable: true },
        definition: { value: definition, enumerable: true },
        snapshot: { value: () => ({ ...snapshotFields(fields, read), id, type }) },
      })
      installFieldGetters(this, fields, read)
      Object.preventExtensions(this)
    }
  }

  // Each constructed instance receives the metadata and every field getter above.
  return Model as BlockModelClass<Type, Fields>
}

export function validateBlockModel<Type extends string, Fields extends ObjectFields>(
  Model: BlockModelClass<Type, Fields>,
) {
  const base = Model[modelBase]
  if (!base || Model.type !== base.type || Model.fields !== base.fields) {
    throw new TypeError("Expected a BlockModel subclass with inherited type and fields.")
  }
  rejectReservedFields(Model.fields, reserved)
  for (
    let prototype: object | null = Model.prototype;
    prototype !== base.prototype;
    prototype = Object.getPrototypeOf(prototype)
  ) {
    if (prototype === null) throw new TypeError("Expected a BlockModel subclass.")
    for (const key of Reflect.ownKeys(prototype)) {
      const descriptor = Object.getOwnPropertyDescriptor(prototype, key)
      if (key === "constructor" && descriptor?.value?.prototype === prototype) continue
      if (typeof key === "string" && (reserved.includes(key) || Object.hasOwn(Model.fields, key))) {
        throw new TypeError(`Block model member conflicts with a field or metadata: ${key}.`)
      }
      if (typeof descriptor?.value !== "function" && !(descriptor?.get && !descriptor.set)) {
        throw new TypeError(`Expected a block model method or getter: ${String(key)}.`)
      }
    }
  }
}
