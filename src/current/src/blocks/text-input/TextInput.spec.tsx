import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"

import { TextInput } from "./TextInput.tsx"

useTestDom()

test("restoring a removed accepted answer preserves its text", () => {
  const editor = new Editor({
    schema: TextInput,
    mode: EditorMode.EditingContent,
    initialContent: TextInput.createSnapshot({
      task: TextInput.fields.task.defaultValue(),
      answers: ["San José", "San José, Costa Rica"],
      comparison: "number",
    }),
  })
  using page = mountEditorView(editor)
  const secondAnswer = '[aria-label="Richtige Antwort 2"]'

  page.click('[aria-label="Richtige Antwort 2 löschen"]')
  expect(page.host.querySelector(secondAnswer)).toBeNull()
  page.clickButton("Rückgängig machen")

  expect(page.control<HTMLInputElement>(secondAnswer).value).toBe("San José, Costa Rica")
})

test("authors can only choose how to compare answers when one looks like math", () => {
  const open = (answers: string[]) =>
    mountEditorView(
      new Editor({
        schema: TextInput,
        mode: EditorMode.EditingContent,
        initialContent: TextInput.createSnapshot({
          task: TextInput.fields.task.defaultValue(),
          answers,
          comparison: "number",
        }),
      }),
    )
  using text = open(["San José"])
  using math = open(["eins", "1"])

  expect(text.host.querySelector("select")).toBeNull()
  expect(math.control<HTMLSelectElement>("select").value).toBe("number")
})
