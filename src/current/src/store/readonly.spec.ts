import { expect, test } from "bun:test"

import type { JSONValue } from "@editor/utils"

import { ReadonlyNodeStore } from "./index.ts"

test("initializes the root once and returns the same reference on subsequent calls", () => {
  const store = new ReadonlyNodeStore()
  const root = store.root.getOrCreate(() => store.cell.create("Initial"))

  expect(store.cell.get(root)).toBe("Initial")
  expect(
    store.root.getOrCreate(() => {
      throw new Error("Initializer ran again")
    }),
  ).toBe(root)
})

test.each<{ value: JSONValue }>([{ value: null }, { value: false }, { value: 0 }, { value: "" }])(
  "retains a falsy root: $value",
  ({ value }) => {
    const store = new ReadonlyNodeStore()
    const root = store.root.getOrCreate(() => store.cell.create(value))

    expect(store.cell.get(root)).toBe(value)
    expect(store.root.getOrCreate(() => store.cell.create("Replacement"))).toBe(root)
  },
)

test("copies caller-owned cell data", () => {
  const store = new ReadonlyNodeStore()
  const input = { nested: ["Initial"] }
  const cell = store.root.getOrCreate(() => store.cell.create(input))

  input.nested.push("Outside mutation")

  expect(store.cell.get(cell)).toEqual({ nested: ["Initial"] })
})

test("keeps nested cell values immutable", () => {
  const store = new ReadonlyNodeStore()
  const cell = store.root.getOrCreate(() => store.cell.create({ nested: ["Initial"] }))
  const nested = Reflect.get(Object(store.cell.get(cell)), "nested")

  expect(Object.isFrozen(cell)).toBe(true)
  expect(Object.isFrozen(nested)).toBe(true)
  expect(Reflect.set(Object(cell), "added", true)).toBe(false)
  expect(Reflect.set(nested, "0", "Changed")).toBe(false)
  expect(store.cell.get(cell)).toEqual({ nested: ["Initial"] })
})

test("copies caller-owned array items and map fields", () => {
  const store = new ReadonlyNodeStore()
  const root = store.root.getOrCreate(() => {
    const cell = store.cell.create("Initial")
    const items = [cell]
    const fields = { cell }
    const array = store.array.create(items)
    const map = store.map.create(fields)

    items.length = 0
    fields.cell = store.cell.create("Different")

    return store.map.create({ array, map })
  })

  expect(store.cell.get(root)).toEqual({ array: ["Initial"], map: { cell: "Initial" } })
})

test("keeps array and map references immutable", () => {
  const store = new ReadonlyNodeStore()
  store.root.getOrCreate(() => {
    const array = store.array.create([store.cell.create("Initial")])
    const map = store.map.create({ array })

    expect(Object.isFrozen(array)).toBe(true)
    expect(Object.isFrozen(map)).toBe(true)
    expect(Reflect.set(array, "0", "Changed")).toBe(false)
    expect(Reflect.set(map, "added", true)).toBe(false)
    expect<JSONValue>(store.array.get(array)).toEqual(["Initial"])
    expect<JSONValue>(store.map.get(map)).toEqual({ array: ["Initial"] })
    return map
  })
})

test("returns falsy map fields rather than treating them as absent", () => {
  const store = new ReadonlyNodeStore()
  store.root.getOrCreate(() => {
    const map = store.map.create({
      null: store.cell.create(null),
      false: store.cell.create(false),
      zero: store.cell.create(0),
      empty: store.cell.create(""),
    })

    expect<JSONValue | undefined>(store.map.getField(map, "null")).toBeNull()
    expect<JSONValue | undefined>(store.map.getField(map, "false")).toBe(false)
    expect<JSONValue | undefined>(store.map.getField(map, "zero")).toBe(0)
    expect<JSONValue | undefined>(store.map.getField(map, "empty")).toBe("")
    return map
  })
})

test("reads only own map fields, including keys shared with object prototypes", () => {
  const store = new ReadonlyNodeStore()
  store.root.getOrCreate(() => {
    const fields = Object.fromEntries(
      ["__proto__", "constructor", "hasOwnProperty", "世界 👋", ""].map((key) => [
        key,
        store.cell.create(key),
      ]),
    )
    const map = store.map.create(fields)

    expect<JSONValue | undefined>(store.map.getField(map, "__proto__")).toBe("__proto__")
    expect<JSONValue | undefined>(store.map.getField(map, "constructor")).toBe("constructor")
    expect<JSONValue | undefined>(store.map.getField(map, "hasOwnProperty")).toBe("hasOwnProperty")
    expect<JSONValue | undefined>(store.map.getField(map, "世界 👋")).toBe("世界 👋")
    expect<JSONValue | undefined>(store.map.getField(map, "")).toBe("")
    expect<JSONValue | undefined>(store.map.getField(map, "toString")).toBeUndefined()
    expect<JSONValue | undefined>(store.map.getField(map, "missing")).toBeUndefined()
    return map
  })
})

test("rejects cell, array, and map creation outside root initialization", () => {
  const store = new ReadonlyNodeStore()
  store.root.getOrCreate(() => store.cell.create("Initial"))

  expect(() => store.cell.create("Added")).toThrow(Error)
  expect(() => store.array.create([])).toThrow(Error)
  expect(() => store.map.create({})).toThrow(Error)
})

test("rejects transactions without executing their callbacks", () => {
  const store = new ReadonlyNodeStore()
  let called = false
  const transact = () =>
    store.transact(() => {
      called = true
    })

  expect(transact).toThrow(Error)
  store.root.getOrCreate(() => {
    expect(transact).toThrow(Error)
    return store.cell.create("Initial")
  })
  expect(called).toBe(false)
})

test("closes failed initialization and permits retrying", () => {
  const store = new ReadonlyNodeStore()
  expect(() =>
    store.root.getOrCreate(() => {
      throw new TypeError("Failed")
    }),
  ).toThrow(TypeError)

  expect(() => store.cell.create("Outside initialization")).toThrow(Error)
  const root = store.root.getOrCreate(() => store.cell.create("Recovered"))
  expect(store.cell.get(root)).toBe("Recovered")
})

test("keeps the revision at zero after initialization and reads", () => {
  const store = new ReadonlyNodeStore()
  expect(store.getRevision()).toBe(0)

  const root = store.root.getOrCreate(() => store.cell.create("Initial"))
  store.cell.get(root)

  expect(store.getRevision()).toBe(0)
})

test("does not notify subscribers when initializing an immutable root", () => {
  const store = new ReadonlyNodeStore()
  let notifications = 0
  const unsubscribe = store.subscribe(() => {
    notifications++
  })

  store.root.getOrCreate(() => store.cell.create("Initial"))

  expect(notifications).toBe(0)
  unsubscribe()
})
