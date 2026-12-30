import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { object } from "./object.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { assignSchemaProperties, bindAsSnapshot, mapSnapshot } from "./transformations.ts"

const namesSchema = mapSnapshot(array(string()), {
  fromStored: (names) => ({ names }),
  toStored: (snapshot: { names: readonly string[] }) => snapshot.names,
})

describe("bindAsSnapshot()", () => {
  test("preserves the schema default", () => {
    const schema = bindAsSnapshot(object({ name: string("Ada") }))

    expect(schema.defaultValue()).toEqual({ name: "Ada" })
  })

  describeWithStores("documents", (getStore) => {
    test("binds the stored value as a snapshot", () => {
      const schema = bindAsSnapshot(object({ name: string() }))

      expect(openRoot(getStore(), schema, { name: "Ada" })).toEqual({ name: "Ada" })
    })
  })
})

describe("mapSnapshot()", () => {
  test("converts defaults to the public format", () => {
    expect(namesSchema.defaultValue()).toEqual({ names: [""] })
  })

  describeWithStores("documents", (getStore) => {
    test("binds a value to the mapped schema class", () => {
      const root = openRoot(getStore(), namesSchema, { names: ["Ada"] })

      expect(root instanceof namesSchema).toBe(true)
      expect(root.constructor).toBe(namesSchema)
    })

    test("round-trips an initial public snapshot", () => {
      const root = openRoot(getStore(), namesSchema, { names: ["Ada", "Grace"] })

      expect(root.snapshot()).toEqual({ names: ["Ada", "Grace"] })
    })

    test("preserves handler methods and maps the edited snapshot", () => {
      const root = openRoot(getStore(), namesSchema, { names: ["Ada", "Grace"] })

      root.insert(1, "Lin")

      expect(root.snapshot()).toEqual({ names: ["Ada", "Lin", "Grace"] })
    })
  })
})

describe("assignSchemaProperties()", () => {
  test("returns the original schema with added properties", () => {
    const schema = { name: "old" }

    const result = assignSchemaProperties(schema, { label: "Name" })

    expect(result === schema).toBe(true)
    expect(result.label).toBe("Name")
  })

  test("overwrites existing properties", () => {
    const schema = { name: "old" }

    expect(assignSchemaProperties(schema, { name: "new" }).name).toBe("new")
  })

  test("preserves properties not being assigned", () => {
    const schema = { defaultValue: () => "Ada" }

    expect(assignSchemaProperties(schema, { label: "Name" }).defaultValue()).toBe("Ada")
  })
})
