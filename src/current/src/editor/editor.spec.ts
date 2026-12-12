import { expect, test } from "bun:test"

import { record, string } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"

import { Editor, EditorMode } from "./editor.ts"

test("editor starts with schema defaults and publishes content and mode changes", () => {
  const editor = new Editor({ schema: string() })
  const observed: EditorMode[] = []
  editor.subscribe(() => observed.push(editor.mode))

  expect(editor.content.snapshot()).toBe("")
  expect(editor.mode).toBe(EditorMode.EditingContent)

  editor.content.set("Updated")
  editor.setMode(EditorMode.Answering)

  expect(editor.content.snapshot()).toBe("Updated")
  expect(observed).toEqual([EditorMode.EditingContent, EditorMode.Answering])
  expect(editor.getRevision()).toBe(2)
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
