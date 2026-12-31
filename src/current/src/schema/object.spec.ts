import { describe, expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { boolean, object, openRoot, string } from "./index.ts"

test("object snapshot guards require and validate every field", () => {
  const schema = object({ name: string(), active: boolean() })
  expect(schema.isSnapshot({ name: "Ada", active: true })).toBe(true)
  expect(schema.isSnapshot({ name: "Ada" })).toBe(false)
  expect(schema.isSnapshot({ name: "Ada", active: "yes" })).toBe(false)
})

describeWithStores("object schemas", (getStore) => {
  test("reads typed fields", () => {
    const root = openRoot(getStore(), object({ name: string(), active: boolean() }), {
      name: "Ada",
      active: false,
    })

    expect(root.name.get()).toBe("Ada")
    expect(root.active.get()).toBe(false)
  })

  test("snapshots child edits", () => {
    const root = openRoot(
      getStore(),
      object({ name: string(), active: boolean(), profile: object({ bio: string() }) }),
      { name: "Ada", active: false, profile: { bio: "Hello" } },
    )

    root.name.set("Grace")
    root.active.set(true)
    root.profile.bio.set("Updated")

    expect(root.snapshot()).toEqual({ name: "Grace", active: true, profile: { bio: "Updated" } })
  })

  test("rejects access to fields removed from stored objects", () => {
    const schema = object({ name: string() })
    const store = getStore()
    const ref = store.root.getOrCreate(() => schema.create(store, { name: "Ada" }))
    const root = schema.bind(store, ref)

    store.map.remove(ref, "name")

    expect(() => root.name).toThrow(TypeError)
  })

  test("rejects snapshots when fields are removed from stored objects", () => {
    const schema = object({ name: string() })
    const store = getStore()
    const ref = store.root.getOrCreate(() => schema.create(store, { name: "Ada" }))
    const root = schema.bind(store, ref)

    store.map.remove(ref, "name")

    expect(() => root.snapshot()).toThrow(TypeError)
  })

  test("supports prototype-named fields", () => {
    const schema = object({ ["__proto__"]: string(), toString: string() })
    const initial = { ["__proto__"]: "proto", toString: "text" }
    const root = openRoot(getStore(), schema, initial)

    expect(root.snapshot()).toEqual(initial)
    expect(root.__proto__.get()).toBe("proto")
    expect(root.constructor).toBe(schema)
    expect(root.toString.get()).toBe("text")
  })

  test("rejects a constructor field reserved for the schema", () => {
    expect(() => object({ constructor: string() })).toThrow(TypeError)
  })

  test("supports empty objects", () => {
    const root = openRoot(getStore(), object({}), {})

    expect(root.snapshot()).toEqual({})
  })
})

describe("object().defaultValue()", () => {
  test("defaults each field", () => {
    const schema = object({ enabled: boolean(), profile: object({ label: string() }) })

    expect(schema.defaultValue()).toEqual({ enabled: false, profile: { label: "" } })
  })

  test("creates fresh nested defaults", () => {
    const schema = object({ profile: object({ label: string() }) })

    expect(schema.defaultValue().profile).not.toBe(schema.defaultValue().profile)
  })
})
