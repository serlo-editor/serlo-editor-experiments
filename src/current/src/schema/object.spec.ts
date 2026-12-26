import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { boolean, object, openRoot, string } from "./index.ts"
import type { ObjectFields } from "./object.ts"

describeWithStores("object schemas", (getStore) => {
  test("reads typed fields and snapshots child edits", () => {
    const initial = { name: "Ada", active: false, profile: { bio: "Hello" } }
    const root = openRoot(
      getStore(),
      object({ name: string(), active: boolean(), profile: object({ bio: string() }) }),
      initial,
    )

    expect(root.snapshot()).toEqual(initial)
    expect(root.name.get()).toBe("Ada")
    expect(root.active.get()).toBe(false)

    root.name.set("Grace")
    root.active.set(true)
    root.profile.bio.set("Updated")

    expect(root.snapshot()).toEqual({ name: "Grace", active: true, profile: { bio: "Updated" } })
  })

  test("rejects fields removed from stored objects", () => {
    const schema = object({ name: string() })
    const store = getStore()
    const ref = store.root.getOrCreate(() => schema.create(store, { name: "Ada" }))
    const root = schema.bind(store, ref)

    store.map.remove(ref, "name")

    expect(() => root.name).toThrow(TypeError)
    expect(() => root.snapshot()).toThrow(TypeError)
  })

  test("supports prototype-named fields", () => {
    const schema = object({ ["__proto__"]: string(), constructor: string(), toString: string() })
    const initial = { ["__proto__"]: "proto", constructor: "ctor", toString: "text" }
    const root = openRoot(getStore(), schema, initial)

    expect(root.snapshot()).toEqual(initial)
    expect(root.__proto__.get()).toBe("proto")
    expect(root.constructor.get()).toBe("ctor")
    expect(root.toString.get()).toBe("text")
  })

  test("supports empty objects", () => {
    const root = openRoot(getStore(), object({}), {})

    expect(root.snapshot()).toEqual({})
  })
})

test("rejects a field named snapshot", () => {
  const fields: ObjectFields = { snapshot: string() }

  expect(() => object(fields)).toThrow(TypeError)
})

test("creates fresh defaults for nested fields", () => {
  const schema = object({ enabled: boolean(), profile: object({ label: string() }) })

  const first = schema.defaultValue()
  const second = schema.defaultValue()

  expect(first).toEqual({ enabled: false, profile: { label: "" } })
  expect(first.profile).not.toBe(second.profile)
})
