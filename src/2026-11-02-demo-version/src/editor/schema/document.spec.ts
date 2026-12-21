import { expect, test } from "bun:test"

import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { YjsNodeStore } from "../storage/index.ts"
import { describeWithStores } from "../test-utils/test-with-stores.ts"
import type { JSONValue } from "../utils/index.ts"
import { array } from "./array.ts"
import { createDocument } from "./document.ts"
import { string } from "./primitives.ts"
import type { Handle, Schema } from "./types.ts"

describeWithStores("Document", (getStore) => {
  test("exposes a root handle and snapshots its current state", () => {
    const store = getStore()
    const schema: Schema<JSONValue, Handle<JSONValue> & { set(value: JSONValue): void }, "cell"> = {
      create(store, snapshot) {
        return store.cell.create(snapshot)
      },
      bind(store, ref) {
        return {
          snapshot: () => store.cell.get(ref),
          set(value) {
            store.transact((write) => write.cell.set(ref, value))
          },
        }
      },
    }
    const document = createDocument(store, schema, "Initial")
    const root = document.root

    expect(root.snapshot()).toBe("Initial")
    expect(document.snapshot()).toBe("Initial")

    root.set("Changed")

    expect(root.snapshot()).toBe("Changed")
    expect(document.snapshot()).toBe("Changed")
  })

  test("opens existing content and ignores the initial snapshot", () => {
    const store = getStore()
    const schema: Schema<JSONValue, Handle<JSONValue>, "cell"> = {
      create: (store, snapshot) => store.cell.create(snapshot),
      bind: (store, ref) => ({ snapshot: () => store.cell.get(ref) }),
    }

    const first = createDocument(store, schema, "First")
    const second = createDocument(store, schema, "Ignored")

    expect(second.snapshot()).toBe("First")
    expect(second.root.snapshot()).toBe("First")
    expect(first.snapshot()).toBe("First")
  })

  test("restores the supplied default in existing document bindings", () => {
    const store = getStore()
    const schema = array(string())
    const first = createDocument(store, schema, ["Default"])
    first.root.remove(0)
    first.root.insert(0, "Edited")
    const reopened = createDocument(store, schema, ["Default"])

    reopened.reset()

    expect(first.snapshot()).toEqual(["Default"])
    expect(reopened.snapshot()).toEqual(["Default"])
  })
})

test("concurrent resets converge on one copy of the default content", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  try {
    const schema = array(string())
    const firstStore = new YjsNodeStore({ doc: firstDoc, awareness: new Awareness(firstDoc) })
    const first = createDocument(firstStore, schema, ["Default"])
    first.root.insert(1, "Extra")
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    const secondStore = new YjsNodeStore({ doc: secondDoc, awareness: new Awareness(secondDoc) })
    const second = createDocument(secondStore, schema, ["Default"])

    first.reset()
    second.reset()
    Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))

    expect(first.snapshot()).toEqual(["Default"])
    expect(second.snapshot()).toEqual(["Default"])
  } finally {
    firstDoc.destroy()
    secondDoc.destroy()
  }
})
