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
    }),
  })
  using page = mountEditorView(editor)
  const secondAnswer = '[aria-label="Richtige Antwort 2"]'

  page.click('[aria-label="Richtige Antwort 2 löschen"]')
  expect(page.host.querySelector(secondAnswer)).toBeNull()
  page.clickButton("Löschen rückgängig machen")

  expect(page.control<HTMLInputElement>(secondAnswer).value).toBe("San José, Costa Rica")
})
