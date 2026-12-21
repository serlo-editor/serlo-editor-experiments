import { expect, test } from "bun:test"

import { richTextDefinition } from "@editor/rich-text"
import { block, record, richText, string } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"

import { Editor, EditorMode } from "./editor.ts"

test("editing default content notifies subscribers until they unsubscribe", () => {
  const editor = new Editor({ schema: string() })
  const observed: string[] = []
  const unsubscribe = editor.subscribe(() => observed.push(editor.content.snapshot()))
  editor.content.set("Draft")
  unsubscribe()
  editor.content.set("Published")

  expect(observed).toEqual(["Draft"])
  expect(editor.content.snapshot()).toBe("Published")
  editor.dispose()
})

test("setting the same mode twice publishes only one change", () => {
  const editor = new Editor({ schema: string() })
  const observed: EditorMode[] = []
  editor.subscribe(() => observed.push(editor.mode))
  editor.setMode(EditorMode.Answering)
  editor.setMode(EditorMode.Answering)

  expect(observed).toEqual([EditorMode.Answering])
  editor.dispose()
})

test("answer edits leave content and feedback intact", () => {
  const editor = new Editor({
    schema: string(),
    answersSchema: record(string()),
    feedbacksSchema: record(string()),
    initialSnapshot: {
      content: "Question",
      answers: { task: "Original" },
      feedbacks: { task: "Pending" },
      attempts: {},
    },
  })

  editor.answers.set("task", "Revised")

  expect(editor.content.snapshot()).toBe("Question")
  expect(editor.answers.snapshot()).toEqual({ task: "Revised" })
  expect(editor.feedbacks.snapshot()).toEqual({ task: "Pending" })
  editor.dispose()
})

test("reset restores initial content without changing the other sections", () => {
  const editor = new Editor({
    schema: string(),
    answersSchema: record(string()),
    feedbacksSchema: record(string()),
    initialSnapshot: { content: "Question", answers: {}, feedbacks: {}, attempts: {} },
  })
  editor.content.set("Revised question")
  editor.answers.set("task", "Response")
  editor.feedbacks.set("task", "Feedback")
  editor.attempts.set("task", 1)

  editor.resetContent()

  expect(editor.snapshot()).toEqual({
    content: "Question",
    answers: { task: "Response" },
    feedbacks: { task: "Feedback" },
    attempts: { task: 1 },
  })
  editor.dispose()
})

test("a batch of attempt writes notifies once with both values readable", () => {
  const editor = new Editor({ schema: string() })
  const observed: ReturnType<typeof editor.attempts.snapshot>[] = []
  editor.subscribe(() => observed.push(editor.attempts.snapshot()))

  editor.batch(() => {
    editor.attempts.set("first", 1)
    editor.attempts.set("second", 2)
  })

  expect(observed).toEqual([{ first: 1, second: 2 }])
  editor.dispose()
})

test("document snapshots round-trip all four sections with stable IDs", () => {
  const schema = block({ type: "question", fields: { prompt: string() }, render: () => null })
  const options = { schema, answersSchema: record(string()), feedbacksSchema: record(string()) }
  const content = schema.createSnapshot({ prompt: "Question" })
  const initialSnapshot = {
    content,
    answers: { [content.id]: "Response" },
    feedbacks: { [content.id]: "Feedback" },
    attempts: { [content.id]: 1 },
  }
  const editor = new Editor({ ...options, initialSnapshot })

  editor.attempts.set(content.id, 2)
  const snapshot = editor.snapshot()
  const restored = new Editor({ ...options, initialSnapshot: snapshot })

  expect(snapshot).toEqual({ ...initialSnapshot, attempts: { [content.id]: 2 } })
  expect(restored.snapshot()).toEqual(snapshot)
  editor.dispose()
  restored.dispose()
})

test("reading and editing a detached snapshot does not write or notify", () => {
  const store = new FlatDocumentStore()
  const schema = richText({
    definition: richTextDefinition.block({ blocks: { paragraph: true, heading: true } }),
  })
  const editor = new Editor({
    schema,
    store,
    initialContent: { type: "doc", content: [{ type: "heading", attrs: { level: 1 } }] },
  })
  const observed: number[] = []
  const revision = store.getRevision()
  editor.subscribe(() => observed.push(editor.getRevision()))

  const snapshot = editor.snapshot()
  const heading = snapshot.content.content?.[0]
  Object.assign(heading?.attrs ?? {}, { level: 2 })

  expect(editor.snapshot().content.content?.[0]?.attrs?.level).toBe(1)
  expect(store.getRevision()).toBe(revision)
  expect(observed).toEqual([])
  editor.dispose()
  store.dispose()
})

test("a new editor can keep editing a caller-owned store after disposal", () => {
  const store = new FlatDocumentStore()
  const editor = new Editor({ schema: string(), store, initialContent: "Draft" })
  editor.attempts.set("task", 1)
  editor.dispose()

  const reopened = new Editor({ schema: string(), store })
  expect(reopened.content.snapshot()).toBe("Draft")
  expect(reopened.attempts.get("task")?.get()).toBe(1)
  reopened.content.set("Updated")

  expect(reopened.content.snapshot()).toBe("Updated")
  reopened.dispose()
  store.dispose()
})
