import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"
import { flushSync } from "react-dom"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleElement } from "../single-element/SingleElement.tsx"

useTestDom()

test("switching practice modes restores the last retry limit", () => {
  const editor = new Editor({
    schema: SingleElement,
    mode: EditorMode.EditingContent,
    initialContent: SingleElement.createSnapshot({
      element: MultipleChoice.defaultValue(),
      policy: { type: "practice", retries: 3 },
    }),
  })
  using page = mountEditorView(editor)
  const settings = page.control<HTMLDetailsElement>("details")
  expect(settings.open).toBe(false)
  expect(settings.querySelector("summary")?.textContent).toBe("Aufgabeneinstellungen")
  settings.open = true
  const mode = page.control<HTMLSelectElement>("select")
  const changeMode = (value: string) =>
    flushSync(() => {
      mode.value = value
      mode.dispatchEvent(new window.Event("change", { bubbles: true }))
    })

  changeMode("submission")
  expect(editor.content.policy.snapshot()).toEqual({ type: "submission" })
  expect(page.host.querySelector('input[type="number"]')).toBeNull()

  changeMode("limited")
  expect(editor.content.policy.snapshot()).toEqual({ type: "practice", retries: 3 })
  expect(page.control<HTMLInputElement>('input[type="number"]').value).toBe("3")
})
