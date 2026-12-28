import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { array } from "./array.ts"
import { openRoot } from "./open-root.ts"
import { string } from "./primitives.ts"
import { assignSchemaProperties, bindAsSnapshot, mapSnapshot } from "./transformations.ts"

const namesSchema = mapSnapshot(array(string()), {
  fromStored: (names) => ({ names }),
  toStored: (snapshot: { names: readonly string[] }) => snapshot.names,
})

describe("bindAsSnapshot()", () => {
  test("preserves the schema default", () => {
    expect(bindAsSnapshot(string("Ada")).defaultValue()).toBe("Ada")
  })

  describeWithStores("documents", (getStore) => {
    test("binds the stored value as a snapshot", () => {
      const schema = bindAsSnapshot(string())

      expect(openRoot(getStore(), schema, "Ada")).toBe("Ada")
    })
  })
})

describe("mapSnapshot()", () => {
  test("converts defaults to the public format", () => {
    expect(namesSchema.defaultValue()).toEqual({ names: [""] })
  })

  describeWithStores("documents", (getStore) => {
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

test("assignSchemaProperties() adds and overwrites properties on the original schema", () => {
  const schema = { name: "old", defaultValue: () => "Ada" }

  const result = assignSchemaProperties(schema, { name: "new", label: "Name" })

  expect(schema === result).toBe(true)
  expect(result.name).toBe("new")
  expect(result.label).toBe("Name")
  expect(result.defaultValue()).toBe("Ada")
})
