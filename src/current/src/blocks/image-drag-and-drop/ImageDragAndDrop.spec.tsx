import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { imageExercise } from "./story-fixture.ts"

useTestDom()

test("removing an authored image zone removes it from the learner preview", () => {
  using page = mountEditorView(
    new Editor({
      schema: SingleElement,
      mode: EditorMode.EditingContent,
      initialContent: SingleElement.createSnapshot({
        element: imageExercise,
        policy: { type: "practice", retries: "unlimited" },
      }),
    }),
  )
  const preview = '[aria-label="Lernvorschau"]'
  expect(page.control(`${preview} [aria-label="Zone 1: Planeten"]`)).toBeDefined()

  page.click('[aria-label="Zone 1 Planeten bearbeiten"]')
  page.click('[aria-label="Zone löschen"]')

  expect(page.host.querySelector(`${preview} [aria-label$=": Planeten"]`)).toBeNull()
  expect(page.host.querySelector(`${preview} [aria-label="Zone 1: Stern"]`)).not.toBeNull()
})
