import { expect, test } from "bun:test"

import { array, object, openRoot, record, string } from "@editor/schema"
import { createPeer } from "@editor/test-utils/yjs-peer"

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
  const store = bob.openStore()
  const revisions: number[] = []
  store.subscribe(() => revisions.push(store.getRevision()))

  const title = openRoot(alice.openStore(), string(), "Initial")
  bob.syncFrom(alice)
  expect(revisions).toEqual([1])

  bob.syncFrom(alice)
  alice.doc.getMap("unrelated").set("value", 1)
  bob.syncFrom(alice)
  expect(revisions).toEqual([1])

  title.set("Second")
  title.set("Third")
  bob.syncFrom(alice)
  expect(revisions).toEqual([1, 2])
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
  const revision = content.getRevision()

  answer.set("Edited")
  bob.syncFrom(alice)

  expect(question.snapshot()).toBe("Question")
  expect(content.getRevision()).toBe(revision)
  const remoteAnswers = bob.openStore("worksheet:answers")
  expect(openRoot(remoteAnswers, string(), "Unused").snapshot()).toBe("Edited")
})
