import { expect, mock, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"
import type { JSONValue } from "@editor/utils"

import { isRichTextId } from "./types.ts"

test("rich-text IDs require the prefix and a nonempty suffix", () => {
  expect(isRichTextId("rich-text:document")).toBe(true)
  expect(isRichTextId("rich-text:")).toBe(false)
  expect(isRichTextId("other:document")).toBe(false)
  expect(isRichTextId(null)).toBe(false)
})

describeWithStores("node kinds", (getStore) => {
  test("distinguishes cells from maps with a value field, arrays, and empty maps", () => {
    const store = getStore()
    expect(store.nodeKind(store.cell.create("pending"))).toBe("cell")
    expect(store.nodeKind(store.map.create({}))).toBe("map")
    const root = store.root.getOrCreate(() =>
      store.map.create({
        scalar: store.cell.create("text"),
        object: store.cell.create({ value: "nested" }),
        map: store.map.create({ value: store.cell.create("nested") }),
        empty: store.map.create({}),
        array: store.array.create([]),
      }),
    )
    const fields = store.map.get(root)
    expect(store.nodeKind(root)).toBe("map")
    for (const [key, kind] of [
      ["scalar", "cell"],
      ["object", "cell"],
      ["map", "map"],
      ["empty", "map"],
      ["array", "array"],
    ] as const) {
      const ref = fields[key]
      if (ref === undefined) throw new Error("Missing test node")
      expect(store.nodeKind(ref)).toBe(kind)
    }
  })
})

describeWithStores("document roots", (getStore) => {
  test("initializes once and returns the existing root on subsequent calls", () => {
    const store = getStore()
    const first = store.cell.create("First")
    const initialize = mock(() => first)

    expect(store.root.getOrCreate(initialize)).toBe(first)
    expect(store.root.getOrCreate(initialize)).toBe(first)
    expect(initialize).toHaveBeenCalledTimes(1)
  })

  test("failed initialization leaves the root available for retry", () => {
    const store = getStore()
    const fail = () => {
      throw new TypeError("Initialization failed")
    }

    expect(() => store.root.getOrCreate(fail)).toThrow(TypeError)
    expect(store.getRevision()).toBe(0)

    const ref = store.cell.create("Recovered")
    expect(store.root.getOrCreate(() => ref)).toBe(ref)
  })
})

describeWithStores("store notifications", (getStore) => {
  test("subscribers see committed values and revisions keep advancing after unsubscribe", () => {
    const store = getStore()
    const cell = store.cell.create("Initial")
    const observed: JSONValue[] = []
    const unsubscribe = store.subscribe(() => observed.push(store.cell.get(cell)))

    store.root.getOrCreate(() => cell)
    expect(observed).toEqual(["Initial"])
    expect(store.getRevision()).toBe(1)

    unsubscribe()
    store.cell.set(cell, "Changed")
    expect(store.getRevision()).toBe(2)
    expect(observed).toEqual(["Initial"])
  })

  test("reads, empty transactions and unchanged writes publish nothing", () => {
    const store = getStore()
    const cell = store.cell.create("Initial")
    const root = store.root.getOrCreate(() => store.map.create({ cell }))
    const revision = store.getRevision()
    const listener = mock(() => {})
    store.subscribe(listener)

    store.transact(() => {})
    store.cell.get(cell)
    store.map.get(root)
    store.cell.set(cell, "Initial")
    store.map.set(root, "cell", cell)
    store.map.remove(root, "missing")

    expect(store.getRevision()).toBe(revision)
    expect(listener).not.toHaveBeenCalled()
  })

  test("each standalone structural edit publishes synchronously", () => {
    const store = getStore()
    const items = store.array.create([])
    const root = store.root.getOrCreate(() => store.map.create({ items }))
    const first = store.cell.create("First")
    const second = store.cell.create("Second")
    const listener = mock(() => {})
    store.subscribe(listener)
    const revision = store.getRevision()

    store.array.insert(items, store.array.get(items).length, first)
    expect(listener).toHaveBeenCalledTimes(1)
    store.array.insert(items, store.array.get(items).length, second)
    expect(listener).toHaveBeenCalledTimes(2)
    expect(store.array.get(items)).toEqual([first, second])
    store.array.remove(items, 0)
    expect(listener).toHaveBeenCalledTimes(3)
    expect(store.array.get(items)).toEqual([second])

    store.map.set(root, "title", store.cell.create("Title"))
    expect(listener).toHaveBeenCalledTimes(4)
    store.map.remove(root, "title")
    expect(listener).toHaveBeenCalledTimes(5)
    expect(store.getRevision()).toBe(revision + 5)
  })

  test("nested writes are readable immediately but publish only after the outer transaction", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(cell)))

    store.transact(() => {
      store.cell.set(cell, "Outer")
      store.transact(() => store.cell.set(cell, "Inner"))

      expect(store.cell.get(cell)).toBe("Inner")
      expect(store.getRevision()).toBe(1)
      expect(observed).toEqual([])
    })

    expect(observed).toEqual(["Inner"])
    expect(store.getRevision()).toBe(2)
  })

  test("errors propagate without rolling back writes or blocking subsequent edits", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(cell)))

    const changeThenFail = () =>
      store.transact(() => {
        store.cell.set(cell, "Changed")
        throw new TypeError("Transaction failed")
      })

    expect(changeThenFail).toThrow(TypeError)
    expect(store.cell.get(cell)).toBe("Changed")
    expect(observed).toEqual(["Changed"])

    store.cell.set(cell, "Recovered")
    expect(observed).toEqual(["Changed", "Recovered"])
  })

  test("disposing twice is safe and stops notifications", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const listener = mock(() => {})
    store.subscribe(listener)

    store.dispose()
    store.dispose()
    store.cell.set(cell, "Changed")

    expect(listener).not.toHaveBeenCalled()
  })
})

describeWithStores("stored values", (getStore) => {
  test("cells preserve falsy values and nested JSON across type changes", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Draft"))
    const values: JSONValue[] = [null, false, 0, "", [], {}, { sections: ["世界 👋", null] }]

    for (const value of values) {
      store.cell.set(cell, value)
      expect(store.cell.get(cell)).toEqual(value)
    }
  })

  test("equal cells can be edited independently", () => {
    const store = getStore()
    const first = store.cell.create("Same")
    const second = store.cell.create("Same")
    store.root.getOrCreate(() => store.array.create([first, second]))

    store.cell.set(first, "Changed")

    expect(store.cell.get(first)).toBe("Changed")
    expect(store.cell.get(second)).toBe("Same")
  })

  test("array edits preserve the order of mixed and nested references", () => {
    const store = getStore()
    const first = store.cell.create("First")
    const middle = store.map.create({})
    const last = store.array.create([])
    const items = store.root.getOrCreate(() => store.array.create([]))

    store.transact(() => {
      store.array.insert(items, store.array.get(items).length, first)
      store.array.insert(items, store.array.get(items).length, last)
      store.array.insert(items, 1, middle)
      expect(store.array.get(items)).toEqual([first, middle, last])
      store.array.remove(items, 1)
    })

    expect(store.array.get(items)).toEqual([first, last])
  })

  test("map replacements and removals preserve other fields and previous reads", () => {
    const store = getStore()
    const title = store.cell.create("Title")
    const original = store.map.create({})
    const replacement = store.array.create([])
    const root = store.root.getOrCreate(() => store.map.create({ title, body: original }))
    const previous = store.map.get(root)

    store.map.set(root, "body", replacement)
    expect(store.map.getField(root, "body")).toBe(replacement)
    expect(store.map.get(root)).toEqual({ title, body: replacement })

    store.map.remove(root, "body")
    expect(store.map.getField(root, "body")).toBeUndefined()
    expect(store.map.get(root)).toEqual({ title })
    expect(previous).toEqual({ title, body: original })
  })

  test("maps treat empty, Unicode and prototype names as ordinary fields", () => {
    const store = getStore()
    const fields = {
      "": store.cell.create("Empty"),
      "世界 👋": store.cell.create("Unicode"),
      ["__proto__"]: store.cell.create("Prototype"),
    }
    const root = store.root.getOrCreate(() => store.map.create(fields))

    expect(store.map.get(root)).toEqual(fields)
    expect(store.map.getField(root, "__proto__")).toBe(fields.__proto__)
    expect(store.map.getField(root, "constructor")).toBeUndefined()
  })
})

describeWithStores("transactions", (getStore) => {
  test("calls the callback without arguments and returns its result", () => {
    const store = getStore()
    const result = { saved: true }
    const callback = mock(() => result)

    expect(store.transact(callback)).toBe(result)
    expect(callback.mock.calls).toEqual([[]])
  })
})
