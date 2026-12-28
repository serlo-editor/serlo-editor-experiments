import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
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
        { id: "old", text: inlineText("Alte Lösung"), correct: true, feedback: "Gut!" },
        { id: "next", text: inlineText("Neue Lösung"), correct: false, feedback: "" },
      ],
    }),
  })
  using page = mountEditorView(editor)

  page.click('[aria-label="Antwort 1 löschen"]')
  page.click('[aria-label="Antwort 1: Falsch"]')
  page.clickButton("Rückgängig machen")

  expect(editor.content.snapshot().options).toEqual([
    { id: "old", text: inlineText("Alte Lösung"), correct: false, feedback: "Gut!" },
    { id: "next", text: inlineText("Neue Lösung"), correct: true, feedback: "" },
  ])
})
