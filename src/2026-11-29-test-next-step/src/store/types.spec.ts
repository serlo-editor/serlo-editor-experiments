import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"
import type { JSONValue } from "@editor/utils"

import { isRichTextId } from "./types.ts"

test("recognizes only nonempty rich-text IDs", () => {
  expect(isRichTextId("rich-text:document")).toBe(true)
  expect(isRichTextId("rich-text:")).toBe(false)
  expect(isRichTextId("other:document")).toBe(false)
  expect(isRichTextId(null)).toBe(false)
})

describeWithStores("DocumentStore", (getStore) => {
  test("dispose is idempotent and stops notifications", () => {
    const store = getStore()
    const ref = store.cell.create("initial")
    store.transact((write) => write.root.save(ref))
    let notifications = 0
    store.subscribe(() => notifications++)

    store.dispose()
    store.dispose()
    store.transact((write) => write.cell.set(ref, "changed"))

    expect(notifications).toBe(0)
  })

  test("increments revision after changes, even without subscribers", () => {
    const store = getStore()
    const ref = store.cell.create("Initial")
    const observed: { revision: number; value: JSONValue }[] = []
    const unsubscribe = store.subscribe(() => {
      observed.push({ revision: store.getRevision(), value: store.cell.get(ref) })
    })

    expect(store.getRevision()).toBe(0)
    store.transact((write) => write.root.save(ref))
    expect(store.getRevision()).toBe(1)
    expect(observed).toEqual([{ revision: 1, value: "Initial" }])

    unsubscribe()
    store.transact((write) => write.cell.set(ref, "Changed"))
    expect(store.getRevision()).toBe(2)
    expect(store.cell.get(ref)).toBe("Changed")
    expect(observed).toEqual([{ revision: 1, value: "Initial" }])
  })

  test("empty transactions, reads, and no-op writes leave revision unchanged", () => {
    const store = getStore()
    const cell = store.cell.create("Initial")
    const ref = store.root.getOrCreate(() => store.map.create({ cell }))
    const revision = store.getRevision()
    const notifications: number[] = []
    store.subscribe(() => notifications.push(store.getRevision()))

    store.transact(() => {})
    store.cell.get(cell)
    store.map.get(ref)
    store.transact((write) => {
      write.cell.set(cell, "Initial")
      write.map.set(ref, "cell", cell)
      write.map.remove(ref, "missing")
      write.root.save(ref)
    })

    expect(store.getRevision()).toBe(revision)
    expect(notifications).toEqual([])
  })

  test("invalidates for array edits, map edits, and root replacement", () => {
    const store = getStore()
    const items = store.array.create([])
    const root = store.map.create({ items })
    store.root.getOrCreate(() => root)
    const revision = store.getRevision()
    const notifications: number[] = []
    store.subscribe(() => notifications.push(store.getRevision()))

    const changes = [
      () => store.transact((tx) => tx.array.insert(items, 0, store.cell.create("Item"))),
      () => store.transact((tx) => tx.array.remove(items, 0)),
      () => store.transact((tx) => tx.map.set(root, "added", store.cell.create("Field"))),
      () => store.transact((tx) => tx.map.remove(root, "added")),
      () => store.transact((tx) => tx.root.save(store.cell.create("Replacement"))),
    ]
    for (const [index, change] of changes.entries()) {
      change()
      expect(store.getRevision()).toBe(revision + index + 1)
    }
    expect(notifications).toEqual([
      revision + 1,
      revision + 2,
      revision + 3,
      revision + 4,
      revision + 5,
    ])
  })

  test("coalesces nested writes into one revision after the outer transaction", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("Initial"))
    const revision = store.getRevision()
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(ref)))

    store.transact((tx) => {
      tx.cell.set(ref, "Outer")
      store.transact((nested) => nested.cell.set(ref, "Inner"))
      tx.cell.set(ref, "Final")
    })

    expect(store.getRevision()).toBe(revision + 1)
    expect(observed).toEqual(["Final"])
  })

  test("publishes partial changes when a transaction throws, but not unchanged failures", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("Initial"))
    const revision = store.getRevision()
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(ref)))
    const error = new TypeError("Transaction failed")

    expect(() =>
      store.transact(() => {
        throw error
      }),
    ).toThrow(TypeError)
    expect(store.getRevision()).toBe(revision)
    expect(observed).toEqual([])

    expect(() =>
      store.transact(() => {
        store.transact((nested) => nested.cell.set(ref, "Changed"))
        throw error
      }),
    ).toThrow(TypeError)
    expect(store.getRevision()).toBe(revision + 1)
    expect(observed).toEqual(["Changed"])

    store.transact((tx) => tx.cell.set(ref, "Recovered"))
    expect(store.getRevision()).toBe(revision + 2)
    expect(observed).toEqual(["Changed", "Recovered"])
  })

  test("initializes the root lazily and publishes its readable value once", () => {
    const store = getStore()
    const ref = store.cell.create("Initial")
    let calls = 0
    const observed: JSONValue[] = []
    store.subscribe(() => observed.push(store.cell.get(ref)))

    expect(
      store.root.getOrCreate(() => {
        calls += 1
        return ref
      }),
    ).toBe(ref)
    expect(
      store.root.getOrCreate(() => {
        calls += 1
        throw new Error("Initializer must not run twice.")
      }),
    ).toBe(ref)
    expect(calls).toBe(1)
    expect(observed).toEqual(["Initial"])
  })

  test("getOrCreate returns a root saved explicitly without running the initializer", () => {
    const store = getStore()
    const first = store.cell.create("First")
    const replacement = store.cell.create("Replacement")
    store.root.getOrCreate(() => first)
    store.transact((tx) => tx.root.save(replacement))

    expect(
      store.root.getOrCreate(() => {
        throw new Error("Existing root must be preserved.")
      }),
    ).toBe(replacement)
  })

  test("permits retrying root initialization after an initializer throws", () => {
    const store = getStore()
    const error = new TypeError("Initialization failed")
    expect(() =>
      store.root.getOrCreate(() => {
        throw error
      }),
    ).toThrow(TypeError)

    const ref = store.cell.create("Recovered")
    expect(store.root.getOrCreate(() => ref)).toBe(ref)
  })

  test("reads JSON values without losing empty or falsy values", () => {
    const store = getStore()
    const values: readonly JSONValue[] = [
      null,
      false,
      0,
      "",
      [],
      {},
      { sections: [{ heading: "世界 👋", content: [null, false, 0, ""] }] },
    ]
    const cells = values.map((value) => ({ ref: store.cell.create(value), value }))
    store.transact((write) => write.root.save(store.array.create(cells.map(({ ref }) => ref))))

    for (const { ref, value } of cells) {
      expect(store.cell.get(ref)).toEqual(value)
    }
  })

  test("rejects every operation on an expired writer before changing content", () => {
    const store = getStore()
    const cell = store.cell.create("Initial")
    const array = store.array.create([cell])
    const map = store.map.create({ array })
    store.root.getOrCreate(() => map)
    const revision = store.getRevision()
    const expired = store.transact((write) => write)

    for (const change of [
      () => expired.root.save(map),
      () => expired.cell.set(cell, "Changed"),
      () => expired.array.remove(array, 0),
      () => expired.array.insert(array, 0, store.cell.create("Added")),
      () => expired.map.set(map, "added", store.cell.create("Added")),
      () => expired.map.remove(map, "array"),
    ]) {
      expect(change).toThrow(Error)
    }
    expect(store.cell.get(cell)).toBe("Initial")
    expect(store.array.get(array)).toEqual([cell])
    expect(store.map.get(map)).toEqual({ array })
    expect(store.getRevision()).toBe(revision)
  })

  test("reads map fields with references of every node kind", () => {
    const store = getStore()
    const cell = store.cell.create("Title")
    const array = store.array.create([])
    const nested = store.map.create({})
    const root = store.root.getOrCreate(() => store.map.create({ cell, array, nested }))

    expect(store.map.get(root)).toEqual({ cell, array, nested })
  })

  test("sets and replaces map fields inside and after transactions", () => {
    const documentStore = getStore()
    const rootRef = documentStore.map.create({})
    documentStore.transact((write) => write.root.save(rootRef))
    const cellRef = documentStore.cell.create(false)
    const nestedCellRef = documentStore.cell.create("Nested")
    const arrayRef = documentStore.array.create([nestedCellRef])
    const mapRef = documentStore.map.create({})

    for (const ref of [cellRef, arrayRef, mapRef]) {
      documentStore.transact((tx) => {
        tx.map.set(rootRef, "content", ref)
        expect(documentStore.map.get(rootRef)).toEqual({ content: ref })
      })
      expect(documentStore.map.get(rootRef)).toEqual({ content: ref })
    }

    const titleRef = documentStore.cell.create("Title")
    const flagRef = documentStore.cell.create(false)
    documentStore.transact((tx) => {
      tx.map.set(rootRef, "title", titleRef)
      tx.map.set(mapRef, "flag", flagRef)
    })
    expect(documentStore.map.get(rootRef)).toEqual({ content: mapRef, title: titleRef })
    expect(documentStore.map.get(mapRef)).toEqual({ flag: flagRef })
  })

  test("preserves empty, Unicode, and object-prototype field names", () => {
    const documentStore = getStore()
    const keys = ["", "世界 👋", "__proto__", "constructor", "toString"]
    const fields = Object.fromEntries(keys.map((key) => [key, documentStore.cell.create(key)]))
    const rootRef = documentStore.map.create(fields)
    documentStore.transact((write) => write.root.save(rootRef))

    expect(documentStore.map.get(rootRef)).toEqual(fields)
    const replacements = Object.fromEntries(
      keys.map((key) => [key, documentStore.cell.create(`Changed ${key}`)]),
    )
    documentStore.transact((tx) => {
      for (const [key, ref] of Object.entries(replacements)) {
        tx.map.set(rootRef, key, ref)
      }
    })
    expect(documentStore.map.get(rootRef)).toEqual(replacements)
  })

  test("removes map fields idempotently without mutating previous reads", () => {
    const store = getStore()
    const keep = store.cell.create("Kept")
    const removed = store.cell.create("Removed")
    const ref = store.root.getOrCreate(() => store.map.create({ keep, remove: removed }))
    const previous = store.map.get(ref)

    store.transact((write) => {
      write.map.remove(ref, "remove")
      write.map.remove(ref, "remove")
      write.map.remove(ref, "missing")
    })

    expect(store.map.get(ref)).toEqual({ keep })
    expect(previous).toEqual({ keep, remove: removed })
  })

  test("gets individual map fields and observes replacements and removals", () => {
    const store = getStore()
    const original = store.cell.create("Original")
    const replacement = store.array.create([])
    const root = store.root.getOrCreate(() => store.map.create({ ["__proto__"]: original }))

    expect(store.map.getField(root, "__proto__")).toBe(original)
    expect(store.map.getField(root, "missing")).toBeUndefined()
    store.transact((write) => write.map.set(root, "__proto__", replacement))
    expect(store.map.getField(root, "__proto__")).toBe(replacement)
    store.transact((write) => write.map.remove(root, "__proto__"))
    expect(store.map.getField(root, "__proto__")).toBeUndefined()
  })

  test("reads ordered mixed arrays and their nested references", () => {
    const documentStore = getStore()
    const titleRef = documentStore.cell.create("Title")
    const bodyRef = documentStore.cell.create({ text: "Body" })
    const flagRef = documentStore.cell.create(false)
    const emptyRef = documentStore.array.create([])
    const leafRef = documentStore.array.create([bodyRef])
    const branchRef = documentStore.array.create([emptyRef, leafRef, flagRef])
    const rootRef = documentStore.array.create([titleRef, branchRef])
    documentStore.transact((write) => write.root.save(rootRef))

    expect(documentStore.array.get(rootRef)).toEqual([titleRef, branchRef])
    expect(documentStore.array.get(branchRef)).toEqual([emptyRef, leafRef, flagRef])
    expect(documentStore.array.get(emptyRef)).toEqual([])
    expect(documentStore.array.get(leafRef)).toEqual([bodyRef])
  })

  test("creates distinct references for equal values and edits them independently", () => {
    const documentStore = getStore()
    const firstRef = documentStore.cell.create("Same")
    const secondRef = documentStore.cell.create("Same")
    const firstArrayRef = documentStore.array.create([])
    const secondArrayRef = documentStore.array.create([])
    const firstMapRef = documentStore.map.create({})
    const secondMapRef = documentStore.map.create({})
    const rootRef = documentStore.array.create([
      firstRef,
      secondRef,
      firstArrayRef,
      secondArrayRef,
      firstMapRef,
      secondMapRef,
    ])
    documentStore.transact((write) => write.root.save(rootRef))
    const addedToArray = documentStore.cell.create("In array")
    const addedToMap = documentStore.cell.create("In map")
    documentStore.transact((tx) => {
      tx.cell.set(firstRef, "Changed")
      tx.array.insert(firstArrayRef, 0, addedToArray)
      tx.map.set(firstMapRef, "added", addedToMap)
    })

    expect(documentStore.cell.get(firstRef)).toBe("Changed")
    expect(documentStore.cell.get(secondRef)).toBe("Same")
    expect(documentStore.array.get(firstArrayRef)).toEqual([addedToArray])
    expect(documentStore.array.get(secondArrayRef)).toEqual([])
    expect(documentStore.map.get(firstMapRef)).toEqual({ added: addedToMap })
    expect(documentStore.map.get(secondMapRef)).toEqual({})
  })

  test("reads replacements inside and after transactions, including type changes", () => {
    const documentStore = getStore()
    const ref = documentStore.cell.create("Draft")
    documentStore.transact((write) => write.root.save(ref))
    const replacements: readonly JSONValue[] = [
      { title: "Published" },
      [1, null],
      false,
      0,
      "",
      null,
    ]

    for (const value of replacements) {
      documentStore.transact((tx) => {
        tx.cell.set(ref, value)
        expect(documentStore.cell.get(ref)).toEqual(value)
      })

      expect(documentStore.cell.get(ref)).toEqual(value)
    }
  })

  test("reads insertions into empty arrays and at beginning, middle, and end", () => {
    const documentStore = getStore()
    const firstRef = documentStore.cell.create("First")
    const secondRef = documentStore.cell.create("Second")
    const thirdRef = documentStore.cell.create("Third")
    const nestedCellRef = documentStore.cell.create("Nested")
    const nestedRef = documentStore.map.create({ content: nestedCellRef })
    const rootRef = documentStore.array.create([])
    documentStore.transact((write) => write.root.save(rootRef))

    documentStore.transact((tx) => {
      tx.array.insert(rootRef, 0, secondRef)
      expect(documentStore.array.get(rootRef)).toEqual([secondRef])
      tx.array.insert(rootRef, 0, firstRef)
      expect(documentStore.array.get(rootRef)).toEqual([firstRef, secondRef])
      tx.array.insert(rootRef, 1, nestedRef)
      expect(documentStore.array.get(rootRef)).toEqual([firstRef, nestedRef, secondRef])
      tx.array.insert(rootRef, 3, thirdRef)
      expect(documentStore.array.get(rootRef)).toEqual([firstRef, nestedRef, secondRef, thirdRef])
    })

    expect(documentStore.array.get(rootRef)).toEqual([firstRef, nestedRef, secondRef, thirdRef])
  })

  test("returns the transaction callback result independently of stored values", () => {
    const store = getStore()
    const result = { status: "Done" }

    expect(store.transact(() => result)).toBe(result)
  })
})

describeWithStores("transaction-scoped writers", (getStore) => {
  test("nested writers expire independently and cannot be revived by later transactions", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("Initial"))
    const expired = store.transact((write) => {
      const nested = store.transact((inner) => {
        inner.cell.set(ref, "Inner")
        return inner
      })
      expect(() => nested.cell.set(ref, "Expired inner")).toThrow(Error)
      write.cell.set(ref, "Final")
      return write
    })
    expect(store.cell.get(ref)).toBe("Final")

    store.transact((write) => {
      expect(() => expired.cell.set(ref, "Expired outer")).toThrow(Error)
      write.cell.set(ref, "Later")
    })
    expect(store.cell.get(ref)).toBe("Later")
  })

  test("writers expire after errors and before subscriber notifications", () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("Initial"))
    let failed = store.transact((write) => write)
    const observed: JSONValue[] = []
    store.subscribe(() => {
      expect(() => failed.cell.set(ref, "Subscriber write")).toThrow(Error)
      observed.push(store.cell.get(ref))
    })
    expect(() =>
      store.transact((write) => {
        failed = write
        write.cell.set(ref, "Changed")
        throw new Error("Transaction failed")
      }),
    ).toThrow(Error)
    expect(() => failed.cell.set(ref, "Expired")).toThrow(Error)
    expect(observed).toEqual(["Changed"])
    expect(store.cell.get(ref)).toBe("Changed")
  })

  test("rejects writes after an async callback yields", async () => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create("Initial"))
    const revision = store.getRevision()
    await expect(
      store.transact(async (write) => {
        await Promise.resolve()
        write.cell.set(ref, "Too late")
      }),
    ).rejects.toThrow(Error)
    expect(store.cell.get(ref)).toBe("Initial")
    expect(store.getRevision()).toBe(revision)
  })
})
