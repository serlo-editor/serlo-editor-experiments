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

describeWithStores("document roots", (getStore) => {
  test("initializes once and returns the latest saved root", () => {
    const store = getStore()
    const first = store.cell.create("First")
    const replacement = store.cell.create("Replacement")
    const initialize = mock(() => first)

    expect(store.root.getOrCreate(initialize)).toBe(first)
    expect(store.root.getOrCreate(initialize)).toBe(first)
    store.transact((write) => write.root.save(replacement))

    expect(store.root.getOrCreate(initialize)).toBe(replacement)
    expect(initialize).toHaveBeenCalledTimes(1)
    expect(store.getRevision()).toBe(2)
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
    store.transact((write) => write.cell.set(cell, "Changed"))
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
    store.transact((write) => {
      write.cell.set(cell, "Initial")
      write.map.set(root, "cell", cell)
      write.map.remove(root, "missing")
      write.root.save(root)
    })

    expect(store.getRevision()).toBe(revision)
    expect(listener).not.toHaveBeenCalled()
  })

  test("each structural edit publishes one revision", () => {
    const store = getStore()
    let notifications = 0
    store.subscribe(() => {
      notifications++
      expect(store.getRevision()).toBe(notifications)
    })

    const items = store.array.create([])
    const root = store.root.getOrCreate(() => store.map.create({ items }))
    expect(notifications).toBe(1)

    store.transact((write) => write.array.insert(items, 0, store.cell.create("Item")))
    expect(notifications).toBe(2)
    store.transact((write) => write.array.remove(items, 0))
    expect(notifications).toBe(3)

    store.transact((write) => write.map.set(root, "title", store.cell.create("Title")))
    expect(notifications).toBe(4)
    store.transact((write) => write.map.remove(root, "title"))
    expect(notifications).toBe(5)

    store.transact((write) => write.root.save(store.cell.create("Replacement")))
    expect(notifications).toBe(6)
  })

  test("nested writes are readable immediately but publish only after the outer transaction", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(cell)))

    store.transact((write) => {
      write.cell.set(cell, "Outer")
      store.transact((inner) => inner.cell.set(cell, "Inner"))

      expect(store.cell.get(cell)).toBe("Inner")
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
      store.transact((write) => {
        write.cell.set(cell, "Changed")
        throw new TypeError("Transaction failed")
      })

    expect(changeThenFail).toThrow(TypeError)
    expect(observed).toEqual(["Changed"])

    store.transact((write) => write.cell.set(cell, "Recovered"))
    expect(observed).toEqual(["Changed", "Recovered"])
  })

  test("disposing twice is safe and stops notifications", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const listener = mock(() => {})
    store.subscribe(listener)

    store.dispose()
    store.dispose()
    store.transact((write) => write.cell.set(cell, "Changed"))

    expect(listener).not.toHaveBeenCalled()
  })
})

describeWithStores("stored values", (getStore) => {
  test("cells preserve falsy values and nested JSON across type changes", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Draft"))
    const values: JSONValue[] = [null, false, 0, "", [], {}, { sections: ["世界 👋", null] }]

    for (const value of values) {
      store.transact((write) => {
        write.cell.set(cell, value)
        expect(store.cell.get(cell)).toEqual(value)
      })
      expect(store.cell.get(cell)).toEqual(value)
    }
  })

  test("equal cells can be edited independently", () => {
    const store = getStore()
    const first = store.cell.create("Same")
    const second = store.cell.create("Same")
    store.root.getOrCreate(() => store.array.create([first, second]))

    store.transact((write) => write.cell.set(first, "Changed"))

    expect(store.cell.get(first)).toBe("Changed")
    expect(store.cell.get(second)).toBe("Same")
  })

  test("array edits preserve the order of mixed and nested references", () => {
    const store = getStore()
    const first = store.cell.create("First")
    const middle = store.map.create({})
    const last = store.array.create([])
    const items = store.root.getOrCreate(() => store.array.create([]))

    store.transact((write) => {
      write.array.insert(items, 0, last)
      write.array.insert(items, 0, first)
      write.array.insert(items, 1, middle)
      expect(store.array.get(items)).toEqual([first, middle, last])
      write.array.remove(items, 1)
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

    store.transact((write) => write.map.set(root, "body", replacement))
    expect(store.map.getField(root, "body")).toBe(replacement)
    expect(store.map.get(root)).toEqual({ title, body: replacement })

    store.transact((write) => write.map.remove(root, "body"))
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

describeWithStores("transaction-scoped writers", (getStore) => {
  test("all write operations expire when the transaction returns", () => {
    const store = getStore()
    const cell = store.cell.create("Initial")
    const array = store.array.create([cell])
    const root = store.root.getOrCreate(() => store.map.create({ array }))
    const added = store.cell.create("Added")
    const expired = store.transact((write) => write)

    expect(() => expired.root.save(added)).toThrow(Error)
    expect(() => expired.cell.set(cell, "Changed")).toThrow(Error)
    expect(() => expired.array.remove(array, 0)).toThrow(Error)
    expect(() => expired.array.insert(array, 0, added)).toThrow(Error)
    expect(() => expired.map.set(root, "added", added)).toThrow(Error)
    expect(() => expired.map.remove(root, "array")).toThrow(Error)
    expect(store.getRevision()).toBe(1)
  })

  test("nested writers expire independently and later transactions cannot revive them", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))

    const outer = store.transact((write) => {
      const inner = store.transact((nested) => nested)
      expect(() => inner.cell.set(cell, "Expired inner")).toThrow(Error)
      write.cell.set(cell, "Final")
      return write
    })

    store.transact(() => {
      expect(() => outer.cell.set(cell, "Expired outer")).toThrow(Error)
    })
    expect(store.cell.get(cell)).toBe("Final")
  })

  test("writers expire before subscribers run, even on failure", () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))
    const observed: JSONValue[] = []
    const fail = () =>
      store.transact((write) => {
        store.subscribe(() => {
          expect(() => write.cell.set(cell, "Too late")).toThrow(Error)
          observed.push(store.cell.get(cell))
        })
        write.cell.set(cell, "Changed")
        throw new TypeError("Transaction failed")
      })

    expect(fail).toThrow(TypeError)
    expect(observed).toEqual(["Changed"])
  })

  test("rejects writes after an async callback yields", async () => {
    const store = getStore()
    const cell = store.root.getOrCreate(() => store.cell.create("Initial"))

    const result = store.transact(async (write) => {
      await Promise.resolve()
      write.cell.set(cell, "Too late")
    })

    await expect(result).rejects.toThrow(Error)
    expect(store.cell.get(cell)).toBe("Initial")
  })
})
