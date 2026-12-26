import { expect, expectTypeOf, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import { identity, literal, model } from "./model.ts"
import { string } from "./primitives.ts"
import type { SnapshotOf } from "./types.ts"

const label = string()
const entry = model({ role: literal("example"), key: identity(), label })

expectTypeOf<SnapshotOf<typeof entry>>().toEqualTypeOf<{
  readonly role: "example"
  readonly key: string
  readonly label: string
}>()

describeWithStores("declarative models", (getStore) => {
  test("captures declared metadata while reading the current editable child", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() =>
      entry.create(store, { role: "example", key: "saved", label: "First" }),
    )
    const value = entry.bind(store, ref)

    expectTypeOf(value.role).toEqualTypeOf<"example">()
    expectTypeOf(value.key).toEqualTypeOf<string>()
    expectTypeOf(value.label).toEqualTypeOf<ReturnType<typeof label.bind>>()
    expect(value.label.get()).toBe("First")
    expect(Object.keys(value)).not.toContain("label")

    store.map.set(ref, "role", store.cell.create("changed"))
    store.map.set(ref, "label", store.cell.create("Replacement"))
    store.map.set(ref, "extra", store.cell.create(true))
    expect(value.role).toBe("example")
    expect(value.label.get()).toBe("Replacement")

    value.label.set("Edited")
    expect(value.snapshot()).toEqual({ role: "example", key: "saved", label: "Edited" })
  })

  test("validates captured fields before an earlier custom child creates anything", () => {
    const store = getStore()
    const written: string[] = []
    const custom: typeof label & { marker: string } = {
      ...label,
      marker: "custom",
      defaultValue() {
        return this.marker
      },
      create(store, value) {
        written.push(this.defaultValue())
        return label.create(store, value)
      },
      bind(store, ref) {
        const child = label.bind(store, ref)
        return { ...child, snapshot: () => `${this.marker}: ${child.get()}` }
      },
    }
    const schema = model({ child: custom, token: identity() })

    expect(() => schema.create(store, { child: "content", token: "" })).toThrow(TypeError)
    expect(written).toEqual([])

    const ref = store.root.getOrCreate(() =>
      schema.create(store, { child: "content", token: "saved" }),
    )
    expect(written).toEqual(["custom"])
    expect(schema.defaultValue().child).toBe("custom")
    expect(schema.bind(store, ref).snapshot()).toEqual({ child: "custom: content", token: "saved" })
  })
})
