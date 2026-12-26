import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"

import { SingleChoice } from "../../single-choice/SingleChoice.tsx"

useTestDom()

test("restoring an option does not displace the current single-choice solution", () => {
  const editor = new Editor({
    schema: SingleChoice,
    mode: EditorMode.EditingContent,
    initialContent: SingleChoice.createSnapshot({
      task: SingleChoice.fields.task.defaultValue(),
      options: [
        { id: "old", text: "Alte Lösung", correct: true },
        { id: "next", text: "Neue Lösung", correct: false },
      ],
    }),
  })
  using page = mountEditorView(editor)

  page.click('[aria-label="Antwort 1 löschen"]')
  page.click('[aria-label="Antwort 1: Falsch"]')
  page.clickButton("Löschen rückgängig machen")

  expect(editor.content.snapshot().options).toEqual([
    { id: "old", text: "Alte Lösung", correct: false },
    { id: "next", text: "Neue Lösung", correct: true },
  ])
})
