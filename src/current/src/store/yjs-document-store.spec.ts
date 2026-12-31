import { expect, test } from "bun:test"

import { array, object, openRoot, record, string } from "@editor/schema"
import type { DocumentStore } from "@editor/store"
import { createPeer } from "@editor/test-utils/yjs-peer"

test("recognizes node kinds in data received from another peer", () => {
  using alice = createPeer()
  using bob = createPeer()
  const first = alice.openStore()
  first.root.getOrCreate(() =>
    first.map.create({
      cell: first.cell.create({ value: "json" }),
      map: first.map.create({ value: first.cell.create("child") }),
      empty: first.map.create({}),
      array: first.array.create([]),
    }),
  )
  bob.syncFrom(alice)
  const second: DocumentStore = bob.openStore()
  const root = second.root.getOrCreate(() => {
    throw new Error("Missing synced root")
  })
  const fields = second.map.get(root)
  for (const [key, kind] of [
    ["cell", "cell"],
    ["map", "map"],
    ["empty", "map"],
    ["array", "array"],
  ] as const) {
    const ref = fields[key]
    if (ref === undefined) throw new Error("Missing synced node")
    expect(second.nodeKind(ref)).toBe(kind)
  }
})

test("nested edits sync in both directions", () => {
  using alice = createPeer()
  using bob = createPeer()
  const schema = object({ title: string(), items: array(string()), fields: record(string()) })
  const initial = { title: "Draft", items: ["First"], fields: { old: "A" } }
  const first = openRoot(alice.openStore(), schema, initial)
  bob.syncFrom(alice)
  const second = openRoot(bob.openStore(), schema, schema.defaultValue())
  expect(second.snapshot()).toEqual(initial)

  second.title.set("Edited")
  second.items.insert(1, "Second")
  second.fields.set("new", "B")
  alice.syncFrom(bob)

  expect(first.snapshot()).toEqual({
    title: "Edited",
    items: ["First", "Second"],
    fields: { old: "A", new: "B" },
  })

  first.items.remove(0)
  first.fields.remove("old")
  bob.syncFrom(alice)

  expect(second.items.snapshot()).toEqual(["Second"])
  expect(second.fields.snapshot()).toEqual({ new: "B" })
})

test("concurrent additions to different fields survive on both peers", () => {
  using alice = createPeer()
  using bob = createPeer()
  const schema = record(string())
  const first = openRoot(alice.openStore(), schema, {})
  bob.syncFrom(alice)
  const second = openRoot(bob.openStore(), schema, {})

  first.set("first", "A")
  second.set("second", "B")
  bob.syncFrom(alice)
  alice.syncFrom(bob)

  expect(first.snapshot()).toEqual({ first: "A", second: "B" })
  expect(second.snapshot()).toEqual({ first: "A", second: "B" })
})

test("each remote update notifies once, ignoring duplicate and unrelated changes", () => {
  using alice = createPeer()
  using bob = createPeer()
  const title = openRoot(alice.openStore(), string(), "Initial")
  const store = bob.openStore()
  bob.syncFrom(alice)
  const remoteTitle = openRoot(store, string(), "Unused")
  const observed: string[] = []
  store.subscribe(() => observed.push(remoteTitle.snapshot()))

  bob.syncFrom(alice)
  alice.doc.getMap("unrelated").set("value", 1)
  bob.syncFrom(alice)
  expect(observed).toEqual([])

  title.set("Second")
  title.set("Third")
  bob.syncFrom(alice)
  expect(observed).toEqual(["Third"])

  title.set("Fourth")
  bob.syncFrom(alice)
  expect(observed).toEqual(["Third", "Fourth"])
})

test("reopening a store keeps its content but starts a new local revision", () => {
  using peer = createPeer()
  const store = peer.openStore()
  openRoot(store, string(), "Persisted")
  store.dispose()

  const reopened = peer.openStore()

  expect(openRoot(reopened, string(), "Unused").snapshot()).toBe("Persisted")
  expect(reopened.getRevision()).toBe(0)
})

test("namespaces isolate content and notifications within a shared document", () => {
  using alice = createPeer()
  using bob = createPeer()
  const content = alice.openStore("worksheet:content")
  const answers = alice.openStore("worksheet:answers")
  const question = openRoot(content, string(), "Question")
  const answer = openRoot(answers, string(), "Answer")
  const observed: string[] = []
  content.subscribe(() => observed.push(question.snapshot()))

  answer.set("Edited")
  bob.syncFrom(alice)

  expect(question.snapshot()).toBe("Question")
  expect(observed).toEqual([])
  const remoteAnswers = bob.openStore("worksheet:answers")
  expect(openRoot(remoteAnswers, string(), "Unused").snapshot()).toBe("Edited")
})
