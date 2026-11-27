import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { boolean, object, string } from "./index.ts"
import { openRoot } from "./open-root.ts"
import type { SnapshotOf } from "./types.ts"

describeWithStores("object schemas", (getStore) => {
  test("reads typed fields and snapshots child edits", () => {
    const initial = { name: "Ada", active: false, profile: { bio: "Hello" } }
    const root = openRoot(
      getStore(),
      object({ name: string(), active: boolean(), profile: object({ bio: string() }) }),
      initial,
    )

    expect(root.snapshot()).toEqual(initial)
    expect(root.name.get() satisfies string).toBe("Ada")
    expect(root.active.get() satisfies boolean).toBe(false)

    root.name.set("Grace")
    root.active.set(true)
    root.profile.bio.set("Updated")

    expect(root.snapshot()).toEqual({ name: "Grace", active: true, profile: { bio: "Updated" } })
  })

  test("builds typed nested defaults that can be opened as a document", () => {
    const schema = object({
      title: string(),
      enabled: boolean(),
      profile: object({ label: string() }),
    })
    const initial = schema.defaultValue() satisfies SnapshotOf<typeof schema>
    const root = openRoot(getStore(), schema, initial)

    expect(initial).toEqual({ title: "", enabled: false, profile: { label: "" } })
    expect(root.snapshot()).toEqual({ title: "", enabled: false, profile: { label: "" } })
  })

  test("creates independent nested defaults", () => {
    const schema = object({ profile: object({ label: string() }) })
    const first = schema.defaultValue()
    const second = schema.defaultValue()

    expect(first.profile).not.toBe(second.profile)
  })

  test("rejects fields removed from stored objects", () => {
    const schema = object({ name: string(), bio: string() })
    const store = getStore()
    const ref = store.transact((write) =>
      write.root.save(schema.create(store, { name: "Ada", bio: "Hello" })),
    )
    const root = schema.bind(store, ref)
    store.transact((write) => write.map.remove(ref, "name"))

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

  test("supports field as a schema key", () => {
    const root = openRoot(getStore(), object({ field: string() }), { field: "Value" })

    expect(root.field.get()).toBe("Value")
    expect(root.snapshot()).toEqual({ field: "Value" })
  })

  test("supports empty objects", () => {
    const root = openRoot(getStore(), object({}), {})

    expect(root.snapshot()).toEqual({})
  })
})
