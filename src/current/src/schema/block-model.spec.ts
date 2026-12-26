import { expect, expectTypeOf, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"

import {
  block,
  BlockModel,
  discriminatedUnion,
  exercise,
  openRoot,
  string,
  type SnapshotOf,
  type StoredValueOf,
} from "./index.ts"

class LabelUnit extends BlockModel("label", { title: string() }) {
  get text() {
    return this.title.get()
  }

  rename(title: string) {
    this.title.set(title)
  }
}

const label = exercise({
  unit: LabelUnit,
  answer: { fields: {} },
  feedback: { fields: {} },
  hasAnswer: () => false,
  render({ unit }) {
    expectTypeOf(unit.rename).toEqualTypeOf<(title: string) => void>()
    expectTypeOf(unit.definition.answer.type).toEqualTypeOf<"label">()
    return unit.text
  },
})
const plain = block({ type: "plain", fields: {}, render: () => null })
const mixed = discriminatedUnion([plain, label])
const saved = { id: "stable", type: "label", title: "First" } satisfies SnapshotOf<typeof label>

describeWithStores("class-based block models", (getStore) => {
  test("methods and getters use current fields after edits and rebinding", () => {
    const store = getStore()
    const ref = store.transact(() => store.root.getOrCreate(() => label.create(store, saved)))
    const unit = label.bind(store, ref)

    expect(unit).toBeInstanceOf(LabelUnit)
    expect(unit.definition).toBe(label)
    expect(unit.text).toBe("First")
    expect(Object.keys(unit)).not.toContain("title")
    unit.rename("Edited")

    const rebound = label.bind(store, ref)
    expect(rebound).toBeInstanceOf(LabelUnit)
    expect(rebound.text).toBe("Edited")
    expect(rebound.snapshot()).toEqual({ ...saved, title: "Edited" })

    store.transact(() => store.map.set(ref, "title", store.cell.create("Replacement")))
    expect(unit.text).toBe("Replacement")
    store.map.remove(ref, "title")
    expect(() => unit.text).toThrow(TypeError)
    expect(() => unit.snapshot()).toThrow(TypeError)
  })

  test("a mixed union retains the model API, definition and snapshot after narrowing", () => {
    expectTypeOf<StoredValueOf<typeof label>["definition"]>().toEqualTypeOf<typeof label>()
    expectTypeOf<SnapshotOf<typeof label>>().toExtend<{
      readonly id: string
      readonly type: "label"
      readonly title: string
    }>()
    expectTypeOf<keyof SnapshotOf<typeof label>>().toEqualTypeOf<"id" | "type" | "title">()
    const unit = openRoot(getStore(), mixed, saved)

    if (unit.type !== "label") throw new Error("Expected a label unit.")
    expectTypeOf(unit.rename).toEqualTypeOf<(title: string) => void>()
    expectTypeOf(unit.definition).toEqualTypeOf<typeof label>()
    expectTypeOf(unit.snapshot).returns.toEqualTypeOf<SnapshotOf<typeof label>>()
    expect(unit).toBeInstanceOf(LabelUnit)
    expect(unit.definition).toBe(label)
    expect(unit.snapshot()).toEqual(saved)
  })
})

test("rejects a method that would be shadowed by a field when defining the exercise", () => {
  const method: string = "title"
  class Collision extends BlockModel("collision", { title: string() }) {
    [method]() {
      return "shadowed"
    }
  }

  expect(() =>
    exercise({
      unit: Collision,
      answer: { fields: {} },
      feedback: { fields: {} },
      hasAnswer: () => false,
      render: () => null,
    }),
  ).toThrow(TypeError)
})
