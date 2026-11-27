import { expect, test } from "bun:test"

import { ReadonlyNodeStore, YjsNodeStore } from "@editor/store"
import { describeWithStores } from "@editor/test-utils"
import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { array, boolean, object, record, string } from "./index.ts"
import { openRoot } from "./root.ts"

describeWithStores("record schemas", (getStore) => {
  test("defaults to an empty record", () => {
    expect(record(string()).defaultValue()).toEqual({})
  })

  test("reads existing entries without creating missing ones", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    expect(root.getOrCreate("answer", () => "Fallback").get()).toBe("Initial")
    expect(root.snapshot()).toEqual({ answer: "Initial" })
  })

  test("sets a new entry", () => {
    const root = openRoot(getStore(), record(string()), {})

    root.set("answer", "New")

    expect(root.getOrCreate("answer", () => "Fallback").get()).toBe("New")
    expect(root.snapshot()).toEqual({ answer: "New" })
  })

  test("reflects edits to a bound child", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.getOrCreate("answer", () => "Fallback").set("Edited")

    expect(root.snapshot()).toEqual({ answer: "Edited" })
  })

  test("replaces an existing entry", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.set("answer", "Replacement")

    expect(root.getOrCreate("answer", () => "Fallback").get()).toBe("Replacement")
    expect(root.snapshot()).toEqual({ answer: "Replacement" })
  })

  test("removes an entry and permits re-adding it", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.remove("answer")
    expect(root.snapshot()).toEqual({})

    root.set("answer", "Again")
    expect(root.snapshot()).toEqual({ answer: "Again" })
  })

  test("removing a missing entry has no effect", () => {
    const root = openRoot(getStore(), record(string()), { answer: "Initial" })

    root.remove("missing")
    root.remove("missing")

    expect(root.snapshot()).toEqual({ answer: "Initial" })
  })

  test("getOrCreate initializes a missing entry once and retains later edits", () => {
    const root = openRoot(getStore(), record(string()), {})
    let calls = 0
    const create = () => {
      calls++
      return "Initial"
    }

    expect(root.getOrCreate("answer", create).get()).toBe("Initial")
    root.getOrCreate("answer", create).set("Edited")
    expect(root.getOrCreate("answer", create).get()).toBe("Edited")
    expect(root.snapshot()).toEqual({ answer: "Edited" })
    expect(calls).toBe(1)
  })

  test("reads and edits object children", () => {
    const child = object({ text: string(), selected: array(string()), active: boolean() })
    const root = openRoot(getStore(), record(child), {
      answer: { text: "Question", selected: ["option-a"], active: false },
    })

    const answer = root.getOrCreate("answer", () => ({ text: "", selected: [], active: false }))
    answer.selected.insert(1, "option-b")

    expect(root.snapshot()).toEqual({
      answer: { text: "Question", selected: ["option-a", "option-b"], active: false },
    })
  })

  test("sets an object child with the inferred snapshot type", () => {
    const root = openRoot(
      getStore(),
      record(object({ text: string(), selected: array(string()), active: boolean() })),
      {},
    )

    root.set("answer", { text: "Other", selected: ["option-a"], active: true })

    expect(root.snapshot()).toEqual({
      answer: { text: "Other", selected: ["option-a"], active: true },
    })
    expect(
      root.getOrCreate("answer", () => ({ text: "", selected: [], active: false })).active.get(),
    ).toBe(true)
  })

  test("edits an array child", () => {
    const root = openRoot(getStore(), record(array(string())), { selected: ["option-a"] })

    root.getOrCreate("selected", () => []).insert(1, "option-b")

    expect(root.snapshot()).toEqual({ selected: ["option-a", "option-b"] })
  })

  test("replaces an array child", () => {
    const root = openRoot(getStore(), record(array(string())), { selected: ["option-a"] })

    root.set("selected", ["option-c"])

    expect(root.getOrCreate("selected", () => []).snapshot()).toEqual(["option-c"])
    expect(root.snapshot()).toEqual({ selected: ["option-c"] })
  })

  test.each(["", "世界 👋", "__proto__", "constructor", "toString", "hasOwnProperty"])(
    "treats %j as a record key rather than an inherited entry",
    (key) => {
      const root = openRoot(getStore(), record(string()), {})

      expect(Object.hasOwn(root.snapshot(), key)).toBe(false)
      root.set(key, "Stored")
      expect(root.getOrCreate(key, () => "Fallback").get()).toBe("Stored")
      expect(root.snapshot()).toEqual(Object.fromEntries([[key, "Stored"]]))

      root.remove(key)
      expect(root.snapshot()).toEqual({})
    },
  )

  test("permits removing an entry whose child can no longer be read", () => {
    class ChildUnavailableError extends Error {}
    const child = string()
    let available = true
    const guarded: typeof child = {
      ...child,
      bind(store, ref) {
        if (!available) throw new ChildUnavailableError()
        return child.bind(store, ref)
      },
    }
    const root = openRoot(getStore(), record(guarded), { answer: "Initial" })
    available = false

    expect(() => root.snapshot()).toThrow(ChildUnavailableError)
    expect(() => root.getOrCreate("answer", () => "Fallback")).toThrow(ChildUnavailableError)
    root.remove("answer")
    expect(root.snapshot()).toEqual({})
  })
})

test("read-only records expose existing children, including prototype-name keys", () => {
  const store = new ReadonlyNodeStore()
  const initial = { tags: ["tag"], ["__proto__"]: ["safe"] }
  const root = openRoot(store, record(array(string())), initial)

  expect(root.snapshot()).toEqual(initial)
  expect(root.getOrCreate("tags", () => ["Fallback"]).snapshot()).toEqual(["tag"])
  expect(root.getOrCreate("__proto__", () => ["Fallback"]).snapshot()).toEqual(["safe"])
  expect(Object.hasOwn(root.snapshot(), "constructor")).toBe(false)
})

test("read-only records reject replacement and removal without changing the entry", () => {
  const root = openRoot(new ReadonlyNodeStore(), record(string()), { answer: "Initial" })

  expect(() => root.set("answer", "Replacement")).toThrow(Error)
  expect(() => root.remove("answer")).toThrow(Error)

  expect(root.snapshot()).toEqual({ answer: "Initial" })
})

test("read-only records return a missing child's default without storing it", () => {
  const root = openRoot(new ReadonlyNodeStore(), record(array(string())), { tags: ["tag"] })

  expect(root.getOrCreate("missing", () => ["Fallback"]).snapshot()).toEqual(["Fallback"])
  expect(root.snapshot()).toEqual({ tags: ["tag"] })
})

test("read-only record snapshots cannot change the stored entries", () => {
  const root = openRoot(new ReadonlyNodeStore(), record(array(string())), { tags: ["tag"] })
  const snapshot = root.snapshot()
  const tags = snapshot.tags
  if (!Array.isArray(tags)) throw new Error("Expected tags array.")

  tags.push("Outside mutation")

  expect(root.snapshot()).toEqual({ tags: ["tag"] })
})

test("reopening a read-only record preserves its original entries", () => {
  const store = new ReadonlyNodeStore()
  const schema = record(string())
  openRoot(store, schema, { answer: "Initial" })

  const reopened = openRoot(store, schema, { ignored: "Ignored" })

  expect(reopened.snapshot()).toEqual({ answer: "Initial" })
})

test("read-only records preserve falsy primitive refs", () => {
  const active = openRoot(new ReadonlyNodeStore(), record(boolean()), { answer: false })
  const text = openRoot(new ReadonlyNodeStore(), record(string()), { answer: "" })
  expect(active.getOrCreate("answer", () => true).get()).toBe(false)
  expect(text.getOrCreate("answer", () => "fallback").get()).toBe("")
})

function createYjsRecords() {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const firstStore = new YjsNodeStore({
    doc: firstDoc,
    awareness: firstAwareness,
    storeName: "test",
  })
  const secondStore = new YjsNodeStore({
    doc: secondDoc,
    awareness: secondAwareness,
    storeName: "test",
  })
  const schema = record(string())
  const first = openRoot(firstStore, schema, { answer: "Initial" })
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  const second = openRoot(secondStore, schema, { ignored: "Ignored" })

  return {
    first,
    second,
    firstDoc,
    secondDoc,
    dispose() {
      firstStore.dispose()
      secondStore.dispose()
      firstAwareness.destroy()
      secondAwareness.destroy()
      firstDoc.destroy()
      secondDoc.destroy()
    },
  }
}

test("Yjs records reopen existing entries without replacing them", () => {
  const peers = createYjsRecords()
  try {
    expect(peers.second.snapshot()).toEqual({ answer: "Initial" })
  } finally {
    peers.dispose()
  }
})

test("Yjs records observe remote child edits through an existing bound value", () => {
  const peers = createYjsRecords()
  try {
    const cached = peers.second.getOrCreate("answer", () => "Fallback")

    peers.first.getOrCreate("answer", () => "Fallback").set("Edited")
    Y.applyUpdate(peers.secondDoc, Y.encodeStateAsUpdate(peers.firstDoc))

    expect(cached.get()).toBe("Edited")
    expect(peers.second.snapshot()).toEqual({ answer: "Edited" })
  } finally {
    peers.dispose()
  }
})

test("Yjs records retain entries concurrently added by different peers", () => {
  const peers = createYjsRecords()
  try {
    peers.first.set("first", "A")
    peers.second.set("second", "B")
    Y.applyUpdate(peers.secondDoc, Y.encodeStateAsUpdate(peers.firstDoc))
    Y.applyUpdate(peers.firstDoc, Y.encodeStateAsUpdate(peers.secondDoc))

    expect(peers.first.snapshot()).toEqual({ answer: "Initial", first: "A", second: "B" })
    expect(peers.second.snapshot()).toEqual({ answer: "Initial", first: "A", second: "B" })
  } finally {
    peers.dispose()
  }
})

test("Yjs records propagate removed entries to other peers", () => {
  const peers = createYjsRecords()
  try {
    peers.first.remove("answer")
    Y.applyUpdate(peers.secondDoc, Y.encodeStateAsUpdate(peers.firstDoc))

    expect(peers.second.snapshot()).toEqual({})
  } finally {
    peers.dispose()
  }
})
