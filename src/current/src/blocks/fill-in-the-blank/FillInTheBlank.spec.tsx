import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { FillInTheBlank } from "./FillInTheBlank.tsx"
import { geography } from "./story-fixture.ts"

useTestDom()

test("gap review describes each answer without revealing the missing solution", () => {
  const editor = new Editor({
    schema: SingleElement,
    answersSchema: record(FillInTheBlank.answer),
    mode: EditorMode.Answering,
    initialSnapshot: {
      content: SingleElement.createSnapshot({
        policy: { type: "practice", retries: 1 },
        element: geography,
      }),
      answers: { [geography.id]: { type: "fill-in-the-blank", values: { country: "Costa Rica" } } },
      feedbacks: {},
      attempts: {},
    },
  })
  using page = mountEditorView(editor)

  page.click("footer button")

  const description = (index: number) => {
    const gap = page.control<HTMLInputElement>(`[aria-label="Lücke ${index}"]`)
    expect(gap.readOnly).toBe(true)
    return document.getElementById(gap.getAttribute("aria-describedby") ?? "")?.textContent
  }
  expect(description(1)).toBe("Richtig")
  expect(description(2)).toBe("Fehlt")
  expect(page.host.textContent).not.toContain("San José")
  expect(page.control<HTMLInputElement>('[aria-label="Lücke 2"]').value).toBe("")
})
