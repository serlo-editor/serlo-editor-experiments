import { expect, test } from "bun:test"

import { array, object, openRoot, record, string } from "@editor/schema"
import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { YjsNodeStore } from "./index.ts"

test("nested transactions return their results and publish one readable update with store origin", () => {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  const store = new YjsNodeStore({ doc, awareness, storeName: "test" })
  const cell = store.cell.create("Initial")
  store.root.getOrCreate(() => cell)
  const origins: unknown[] = []
  const observed: unknown[] = []
  doc.on("update", (_update, origin) => origins.push(origin))
  store.subscribe(() => observed.push(store.cell.get(cell)))

  const result = store.transact((write) => {
    write.cell.set(cell, "Outer")
    expect(
      store.transact((nested) => {
        nested.cell.set(cell, "Complete")
        return "nested result"
      }),
    ).toBe("nested result")
    return "outer result"
  })

  expect(result).toBe("outer result")
  expect(store.cell.get(cell)).toBe("Complete")
  expect(origins).toEqual([store])
  expect(observed).toEqual(["Complete"])
  store.dispose()
  awareness.destroy()
  doc.destroy()
})

test("YjsNodeStore synchronizes nested cell, array, and map edits in both directions", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const first = new YjsNodeStore({ doc: firstDoc, awareness: firstAwareness, storeName: "test" })
  const second = new YjsNodeStore({ doc: secondDoc, awareness: secondAwareness, storeName: "test" })
  const schema = object({ cell: string(), items: array(string()), fields: record(string()) })
  const firstRoot = openRoot(first, schema, {
    cell: "Initial",
    items: ["Array child"],
    fields: { child: "Object child" },
  })

  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  const secondRoot = openRoot(second, schema, { cell: "Unused", items: [], fields: {} })
  expect(secondRoot.snapshot()).toEqual({
    cell: "Initial",
    items: ["Array child"],
    fields: { child: "Object child" },
  })

  firstRoot.cell.set("Changed")
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(secondRoot.cell.snapshot()).toBe("Changed")

  secondRoot.items.insert(1, "Inserted")
  Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))
  expect(firstRoot.items.snapshot()).toEqual(["Array child", "Inserted"])

  firstRoot.items.remove(1)
  firstRoot.fields.set("new", "Object edit")
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(secondRoot.items.snapshot()).toEqual(["Array child"])
  expect(secondRoot.fields.snapshot()).toEqual({ child: "Object child", new: "Object edit" })

  secondRoot.fields.remove("child")
  Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))
  expect(firstRoot.fields.snapshot()).toEqual({ new: "Object edit" })

  first.dispose()
  second.dispose()
  firstAwareness.destroy()
  secondAwareness.destroy()
  firstDoc.destroy()
  secondDoc.destroy()
})

test("YjsNodeStore notifies on local and remote edits but ignores unrelated updates", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const first = new YjsNodeStore({ doc: firstDoc, awareness: firstAwareness, storeName: "test" })
  const second = new YjsNodeStore({ doc: secondDoc, awareness: secondAwareness, storeName: "test" })
  const observed: number[] = []
  const unsubscribe = second.subscribe(() => observed.push(second.getRevision()))

  first.transact(() => {})
  expect(first.getRevision()).toBe(0)
  const cell = first.cell.create("Initial")
  first.root.getOrCreate(() => cell)
  const update = Y.encodeStateAsUpdate(firstDoc)
  Y.applyUpdate(secondDoc, update)
  expect(first.getRevision()).toBe(1)
  expect(second.getRevision()).toBe(1)
  expect(observed).toEqual([1])

  Y.applyUpdate(secondDoc, update)
  firstDoc.getMap("unrelated").set("value", 1)
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  secondAwareness.setLocalStateField("user", { name: "Local" })
  expect(first.getRevision()).toBe(1)
  expect(second.getRevision()).toBe(1)
  expect(observed).toEqual([1])

  first.transact((write) => write.cell.set(cell, "Second"))
  first.transact((write) => write.cell.set(cell, "Third"))
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(first.getRevision()).toBe(3)
  expect(second.getRevision()).toBe(2)
  expect(observed).toEqual([1, 2])

  unsubscribe()
  first.transact((write) => write.cell.set(cell, "Fourth"))
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(second.getRevision()).toBe(3)
  expect(observed).toEqual([1, 2])

  first.dispose()
  second.dispose()
  firstAwareness.destroy()
  secondAwareness.destroy()
  firstDoc.destroy()
  secondDoc.destroy()
})

test("reopening an existing root starts with a new local revision", () => {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  const first = new YjsNodeStore({ doc, awareness, storeName: "test" })
  const cell = first.cell.create("Persisted")
  first.root.getOrCreate(() => cell)
  first.dispose()

  const reopened = new YjsNodeStore({ doc, awareness, storeName: "test" })
  expect(reopened.getRevision()).toBe(0)
  expect(
    reopened.root.getOrCreate(() => {
      throw new Error("Existing root should not be reinitialized.")
    }),
  ).toBe(cell)
  expect(reopened.getRevision()).toBe(0)

  reopened.dispose()
  awareness.destroy()
  doc.destroy()
})

test("namespaced stores share a Y.Doc without sharing roots or revisions", () => {
  const doc = new Y.Doc()
  const peer = new Y.Doc()
  const awareness = new Awareness(doc)
  const peerAwareness = new Awareness(peer)
  const content = new YjsNodeStore({ doc, awareness, storeName: "worksheet:content" })
  const answers = new YjsNodeStore({ doc, awareness, storeName: "worksheet:answers" })
  const peerAnswers = new YjsNodeStore({
    doc: peer,
    awareness: peerAwareness,
    storeName: "worksheet:answers",
  })
  try {
    const contentRoot = content.cell.create("Question")
    const answersRoot = answers.cell.create("Answer")
    content.root.getOrCreate(() => contentRoot)
    answers.root.getOrCreate(() => answersRoot)
    expect(content.cell.get(contentRoot)).toBe("Question")
    expect(answers.cell.get(answersRoot)).toBe("Answer")
    expect(content.root.getOrCreate(() => content.cell.create("Replacement"))).toBe(contentRoot)
    expect(answers.root.getOrCreate(() => answers.cell.create("Replacement"))).toBe(answersRoot)
    expect(content.getRevision()).toBe(1)
    expect(answers.getRevision()).toBe(1)

    const contentEvents: number[] = []
    content.subscribe(() => contentEvents.push(content.getRevision()))
    answers.transact((write) => write.cell.set(answersRoot, "Edited"))
    expect(contentEvents).toEqual([])
    expect(content.getRevision()).toBe(1)
    expect(answers.getRevision()).toBe(2)
    Y.applyUpdate(peer, Y.encodeStateAsUpdate(doc))
    expect(openRoot(peerAnswers, string(), "Unused").snapshot()).toBe("Edited")
    expect(peerAnswers.getRevision()).toBe(1)
  } finally {
    content.dispose()
    answers.dispose()
    peerAnswers.dispose()
    awareness.destroy()
    peerAwareness.destroy()
    doc.destroy()
    peer.destroy()
  }
})

test("YjsNodeStore rejects cells missing their value", () => {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  const store = new YjsNodeStore({ doc, awareness, storeName: "test" })
  const cell = store.cell.create("Draft")
  store.root.getOrCreate(() => cell)
  store.transact(() => cell.delete("value"))

  expect(() => store.cell.get(cell)).toThrow(Error)
  store.dispose()
  awareness.destroy()
  doc.destroy()
})
