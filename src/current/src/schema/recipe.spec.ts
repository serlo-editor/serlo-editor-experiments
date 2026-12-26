import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { block, blockRecipe, string } from "./index.ts"
import type { FieldHandle } from "./recipe.ts"

const labelSchema = string()
const labelled = block({
  ...blockRecipe("labelled", ({ field }) => {
    const label = field(labelSchema)
    return {
      fields: { label },
      methods: {
        readLabel: () => label.read().get(),
        fail: () => {
          throw new Error("This method is not part of the snapshot.")
        },
      },
    }
  }),
  render: ({ value }) => value.readLabel(),
})

const alternateSchema = string()

describeWithStores("executable recipes", (getStore) => {
  test("snapshots omit methods; getters and detached methods follow child replacement", () => {
    const store = getStore()
    const saved = labelled.defaultValue()
    const ref = store.root.getOrCreate(() => labelled.create(store, saved))
    const value = labelled.bind(store, ref)
    const { readLabel } = value

    expect(labelled.fields.label).toBe(labelSchema)
    expect(value.snapshot()).toEqual(saved)
    expect(Object.keys(value)).not.toContain("label")
    expect(JSON.parse(JSON.stringify(value.snapshot()))).toEqual(saved)

    store.map.set(ref, "label", store.cell.create("Replacement"))

    expect(readLabel()).toBe("Replacement")
    expect(value.label.get()).toBe("Replacement")
    expect(value.snapshot()).toEqual({ ...saved, label: "Replacement" })

    store.map.remove(ref, "label")

    expect(readLabel).toThrow(TypeError)
    expect(() => value.label).toThrow(TypeError)
    expect(() => value.snapshot()).toThrow(TypeError)
  })

  test.each(["field key", "schema", "method key"] as const)(
    "rejects a changed %s on binding",
    (changed) => {
      let redefine = false
      const schema = block({
        ...blockRecipe("unstable", ({ field }) => {
          const label = field(redefine && changed === "schema" ? alternateSchema : labelSchema)
          const readLabel = () => label.read().get()
          return {
            fields: { [redefine && changed === "field key" ? "renamed" : "label"]: label },
            methods: {
              [redefine && changed === "method key" ? "renamed" : "readLabel"]: readLabel,
            },
          }
        }),
        render: () => null,
      })
      const store = getStore()
      const ref = store.root.getOrCreate(() => schema.create(store, schema.defaultValue()))
      redefine = true

      expect(() => schema.bind(store, ref)).toThrow("Recipe declaration changed")
    },
  )
})

test("cannot read a field eagerly during declaration", () => {
  expect(() =>
    blockRecipe("eager", ({ field }) => {
      const label = field(labelSchema)
      label.read()
      return { fields: { label }, methods: {} }
    }),
  ).toThrow("unbound recipe field")
})

test("rejects one handle returned under two field keys", () => {
  expect(() =>
    blockRecipe("reused", ({ field }) => {
      const label = field(labelSchema)
      return { fields: { label, alias: label }, methods: {} }
    }),
  ).toThrow(TypeError)
})

test("rejects a handle from a different declaration", () => {
  let foreign: FieldHandle<typeof labelSchema> | undefined
  blockRecipe("owner", ({ field }) => {
    foreign = field(labelSchema)
    return { fields: { label: foreign }, methods: {} }
  })

  expect(() =>
    blockRecipe("borrower", ({ field }) => ({
      fields: { label: foreign ?? field(labelSchema) },
      methods: {},
    })),
  ).toThrow(TypeError)
})

test.each(["label", "snapshot", "id", "type", "definition"])(
  "rejects the conflicting method name %s",
  (name) => {
    expect(() =>
      blockRecipe("conflict", ({ field }) => ({
        fields: { label: field(labelSchema) },
        methods: { [name]: () => null },
      })),
    ).toThrow(TypeError)
  },
)
