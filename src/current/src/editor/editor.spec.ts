import { expect, test } from "bun:test"

import { record, string } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"

import { Editor, EditorMode } from "./editor.ts"

test("editing default content notifies subscribers until they unsubscribe", () => {
  const editor = new Editor({ schema: string() })
  const observed: string[] = []
  const unsubscribe = editor.subscribe(() => observed.push(editor.content.snapshot()))
  expect(editor.content.snapshot()).toBe("")

  editor.content.set("Draft")
  unsubscribe()
  editor.content.set("Published")

  expect(observed).toEqual(["Draft"])
  expect(editor.content.snapshot()).toBe("Published")
  expect(editor.getRevision()).toBe(2)
  editor.dispose()
})

test("setting the same mode twice publishes only one change", () => {
  const editor = new Editor({ schema: string() })
  const observed: EditorMode[] = []
  editor.subscribe(() => observed.push(editor.mode))
  expect(editor.mode).toBe(EditorMode.EditingContent)

  editor.setMode(EditorMode.Answering)
  editor.setMode(EditorMode.Answering)

  expect(observed).toEqual([EditorMode.Answering])
  expect(editor.getRevision()).toBe(1)
  editor.dispose()
})

test("answer edits leave content and feedback intact", () => {
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: string(),
    answersSchema: record(string()),
    feedbacksSchema: record(string()),
    initialSnapshot: {
      content: "Question",
      answers: { task: "Original" },
      feedbacks: { task: "Pending" },
    },
  })

  expect(editor.answers.snapshot()).toEqual({ task: "Original" })
  editor.answers.set("task", "Revised")

  expect(editor.content.snapshot()).toBe("Question")
  expect(editor.answers.snapshot()).toEqual({ task: "Revised" })
  expect(editor.feedbacks.snapshot()).toEqual({ task: "Pending" })
  expect(editor.getRevision()).toBe(1)
  editor.dispose()
})

test("a new editor can keep editing a caller-owned store after disposal", () => {
  const store = new FlatDocumentStore()
  const editor = new Editor({ schema: string(), store, initialContent: "Draft" })
  editor.dispose()

  const reopened = new Editor({ schema: string(), store })
  expect(reopened.content.snapshot()).toBe("Draft")
  reopened.content.set("Updated")

  expect(reopened.getRevision()).toBe(1)
  expect(reopened.content.snapshot()).toBe("Updated")
  expect(editor.getRevision()).toBe(0)
  reopened.dispose()
  store.dispose()
})
