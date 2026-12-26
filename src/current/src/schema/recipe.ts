import type { ObjectFields } from "./object.ts"
import type { AnySchema, StoredValue, StoredValueOf } from "./types.ts"

export interface FieldHandle<S extends AnySchema> {
  readonly schema: S
  read(): StoredValueOf<S>
}

type Handles = Readonly<Record<string, FieldHandle<AnySchema>>>
type Schemas<Fields extends Handles> = { readonly [Key in keyof Fields]: Fields[Key]["schema"] }
export type RecipeMethods = Readonly<Record<string, (...args: never[]) => unknown>>

type RecipeContext = { field<S extends AnySchema>(schema: S): FieldHandle<S> }
type Recipe<Fields extends Handles, Methods extends RecipeMethods> = (context: RecipeContext) => {
  fields: Fields
  methods: Methods
}

type ReadChild = <S extends AnySchema>(key: string, schema: S) => StoredValueOf<S>
export type BindRecipe<Methods extends RecipeMethods> = (read: ReadChild) => {
  fields: ReadonlyArray<readonly [string, () => StoredValue]>
  methods: Methods
}

export const bindRecipe = Symbol("bindRecipe")
export const blockReserved = ["snapshot", "id", "type", "definition"]

/** Declare stable field schemas and closures. Read handles only inside the returned methods. */
export function blockRecipe<
  const Type extends string,
  Fields extends Handles,
  Methods extends RecipeMethods,
>(type: Type, declare: Recipe<Fields, Methods>) {
  if (typeof type !== "string" || !type) throw new TypeError("Expected block type.")
  const model = compileRecipe(declare, blockReserved)
  // The runner collects every own field key with exactly the schema of its handle.
  return { type, fields: Object.freeze(model.fields) as Schemas<Fields>, [bindRecipe]: model.bind }
}

export function fieldMapRecipe(fields: ObjectFields, reserved: readonly string[]) {
  return compileRecipe(
    ({ field }) => ({
      fields: Object.fromEntries(
        Object.entries(fields).map(([key, schema]) => [key, field(schema)]),
      ),
      methods: {},
    }),
    reserved,
  )
}

function compileRecipe<Methods extends RecipeMethods>(
  declare: Recipe<Handles, Methods>,
  reserved: readonly string[],
) {
  const definition = runRecipe(declare, reserved)
  const schemas = new Map(definition.fields.map(([key, handle]) => [key, handle.schema]))
  const methodNames = new Set(definition.methods.map(([key]) => key))
  const bind: BindRecipe<Methods> = (read) => {
    const invocation = runRecipe(declare, reserved)
    if (
      invocation.fields.length !== schemas.size ||
      invocation.fields.some(([key, handle]) => schemas.get(key) !== handle.schema) ||
      invocation.methods.length !== methodNames.size ||
      invocation.methods.some(([key]) => !methodNames.has(key))
    ) {
      throw new TypeError("Recipe declaration changed between definition and binding.")
    }

    return {
      fields: invocation.fields.map(([key, handle, attach]) => {
        attach(key, read)
        return [key, handle.read]
      }),
      // All own methods come from this invocation, with their signatures unchanged.
      methods: Object.fromEntries(invocation.methods) as Methods,
    }
  }
  return { fields: Object.fromEntries(schemas), bind }
}

function runRecipe<Methods extends RecipeMethods>(
  declare: Recipe<Handles, Methods>,
  reserved: readonly string[],
) {
  const handles = new Map<FieldHandle<AnySchema>, (key: string, read: ReadChild) => void>()
  const result = declare({
    field<S extends AnySchema>(schema: S): FieldHandle<S> {
      let reader: (() => StoredValueOf<S>) | undefined
      const token: FieldHandle<S> = Object.freeze({
        schema,
        read() {
          if (!reader)
            throw new TypeError("Cannot read an unbound recipe field during declaration.")
          return reader()
        },
      })
      handles.set(token, (key, read) => {
        reader = () => read(key, schema)
      })
      return token
    },
  })

  const names = new Set(reserved)
  const fields = Object.entries(result.fields).map(([key, token]) => {
    if (names.has(key)) throw new TypeError(`Reserved recipe field: ${key}.`)
    names.add(key)
    const attach = handles.get(token)
    if (!attach) throw new TypeError(`Foreign or reused recipe field handle: ${key}.`)
    handles.delete(token)
    return [key, token, attach] as const
  })
  const methods = Object.entries(result.methods).map(([key, method]) => {
    if (names.has(key)) throw new TypeError(`Conflicting recipe method: ${key}.`)
    if (typeof method !== "function") throw new TypeError(`Expected recipe method: ${key}.`)
    return [key, method] as const
  })
  return { fields, methods }
}
