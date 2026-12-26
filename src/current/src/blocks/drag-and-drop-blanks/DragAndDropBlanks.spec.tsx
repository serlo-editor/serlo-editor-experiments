import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"
import { flushSync } from "react-dom"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { duplicateLabels } from "./story-fixture.ts"

useTestDom()

test("the learner pool follows authored distractors", () => {
  const editor = new Editor({
    schema: SingleElement,
    mode: EditorMode.EditingContent,
    initialContent: SingleElement.createSnapshot({
      element: duplicateLabels,
      policy: { type: "practice", retries: "unlimited" },
    }),
  })
  using page = mountEditorView(editor)
  const exercise = editor.content.element
  if (exercise.type !== "drag-and-drop-blanks") throw new Error("Missing blanks exercise")
  const pool = () =>
    page.control('[aria-label="Lernvorschau"] [role="group"][aria-label="Antworten"]')

  flushSync(() => exercise.distractors.insert(0, { id: "mouse", text: "Maus" }))
  expect(pool().textContent).toContain("Maus")

  page.click('[aria-label="Maus entfernen"]')
  expect(pool().textContent).not.toContain("Maus")
})
