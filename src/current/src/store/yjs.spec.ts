import { expect, test } from "bun:test"

import { array, object, openRoot, record, string } from "@editor/schema"
import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { YjsDocumentStore } from "./index.ts"

test("YjsDocumentStore synchronizes nested cell, array, and map edits in both directions", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const first = new YjsDocumentStore({
    doc: firstDoc,
    awareness: firstAwareness,
    storeName: "test",
  })
  const second = new YjsDocumentStore({
    doc: secondDoc,
    awareness: secondAwareness,
    storeName: "test",
  })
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

test("YjsDocumentStore merges concurrent additions to different map fields", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const firstStore = new YjsDocumentStore({
    doc: firstDoc,
    awareness: firstAwareness,
    storeName: "test",
  })
  const secondStore = new YjsDocumentStore({
    doc: secondDoc,
    awareness: secondAwareness,
    storeName: "test",
  })
  const schema = record(string())
  const first = openRoot(firstStore, schema, {})
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  const second = openRoot(secondStore, schema, {})

  first.set("first", "A")
  second.set("second", "B")
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  Y.applyUpdate(firstDoc, Y.encodeStateAsUpdate(secondDoc))

  expect(first.snapshot()).toEqual({ first: "A", second: "B" })
  expect(second.snapshot()).toEqual({ first: "A", second: "B" })

  firstStore.dispose()
  secondStore.dispose()
  firstAwareness.destroy()
  secondAwareness.destroy()
  firstDoc.destroy()
  secondDoc.destroy()
})

test("YjsDocumentStore notifies on remote edits but ignores duplicate and unrelated updates", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  const firstAwareness = new Awareness(firstDoc)
  const secondAwareness = new Awareness(secondDoc)
  const first = new YjsDocumentStore({
    doc: firstDoc,
    awareness: firstAwareness,
    storeName: "test",
  })
  const second = new YjsDocumentStore({
    doc: secondDoc,
    awareness: secondAwareness,
    storeName: "test",
  })
  const observed: number[] = []
  second.subscribe(() => observed.push(second.getRevision()))

  const cell = first.cell.create("Initial")
  first.root.getOrCreate(() => cell)
  const update = Y.encodeStateAsUpdate(firstDoc)
  Y.applyUpdate(secondDoc, update)
  expect(observed).toEqual([1])

  Y.applyUpdate(secondDoc, update)
  firstDoc.getMap("unrelated").set("value", 1)
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(observed).toEqual([1])

  first.transact((write) => write.cell.set(cell, "Second"))
  first.transact((write) => write.cell.set(cell, "Third"))
  Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
  expect(first.getRevision()).toBe(3)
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
  const first = new YjsDocumentStore({ doc, awareness, storeName: "test" })
  const cell = first.cell.create("Persisted")
  first.root.getOrCreate(() => cell)
  first.dispose()

  const reopened = new YjsDocumentStore({ doc, awareness, storeName: "test" })
  const root = reopened.root.getOrCreate(() => {
    throw new Error("Existing root should not be reinitialized.")
  })
  expect(root).toBe(cell)
  expect(reopened.cell.get(cell)).toBe("Persisted")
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
  const content = new YjsDocumentStore({ doc, awareness, storeName: "worksheet:content" })
  const answers = new YjsDocumentStore({ doc, awareness, storeName: "worksheet:answers" })
  const peerAnswers = new YjsDocumentStore({
    doc: peer,
    awareness: peerAwareness,
    storeName: "worksheet:answers",
  })
  try {
    const contentRoot = content.cell.create("Question")
    const answersRoot = answers.cell.create("Answer")
    content.root.getOrCreate(() => contentRoot)
    answers.root.getOrCreate(() => answersRoot)

    const contentEvents: number[] = []
    content.subscribe(() => contentEvents.push(content.getRevision()))
    answers.transact((write) => write.cell.set(answersRoot, "Edited"))
    expect(content.cell.get(contentRoot)).toBe("Question")
    expect(contentEvents).toEqual([])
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

test("YjsDocumentStore rejects cells missing their value", () => {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  const store = new YjsDocumentStore({ doc, awareness, storeName: "test" })
  const cell = store.cell.create("Draft")
  store.root.getOrCreate(() => cell)
  cell.delete("value")

  expect(() => store.cell.get(cell)).toThrow(Error)
  store.dispose()
  awareness.destroy()
  doc.destroy()
})
