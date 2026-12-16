import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/free-text/FreeText"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

async function enter(
  view: Parameters<Parameters<typeof testStory>[2]>[0],
  selector: string,
  value: string,
) {
  await view.click(selector)
  await view.press("ControlOrMeta+A")
  await view.type(value)
}

testStory(
  `${story}/Authoring`,
  "author edits a rich prompt and nonnegative minimum with isolated preview",
  async (view) => {
    await waitForText(view, author, "Mindestlänge der Antwort")
    await expectElement(view, `${author} [role=textbox]`)
    await expectElement(view, `${author} input[type=number][min="0"]`)
    await waitForText(view, author, "0 bedeutet keine Mindestlänge")
    await enter(view, `${author} input[type=number]`, "15")
    await expectElement(view, `${preview} textarea[aria-label="Deine Antwort"]`)
    await enter(view, `${preview} textarea`, "   Hallo   ")
    await waitForText(view, preview, "Noch 10 Zeichen")
    await expectElement(view, `${preview} button:disabled`)
    await expectNoElement(view, `${preview} input[type=number]`)
  },
)

testStory(
  `${story}/Answering`,
  "trimmed response needs explicit ungraded submission independent of checking",
  async (view) => {
    const field = `${content} textarea[aria-label="Deine Antwort"]`
    const submit = `${content} section button`
    await waitForText(view, content, "Was bedeutet Solidarität")
    await expectElement(view, `${submit}:disabled`)
    await expectNoElement(view, `${content} footer button`)
    await enter(view, field, "   ")
    await expectElement(view, `${submit}:disabled`)
    await enter(view, field, "  Hallo  ")
    await waitForText(view, content, "Noch 5 Zeichen")
    await expectElement(view, `${submit}:disabled`)
    await enter(view, field, "  Guten Morgen  ")
    await waitForText(view, content, "12 Zeichen")
    await expectElement(view, `${submit}:not(:disabled)`)
    await expectNoElement(view, `${content} [role=status]`)
    await view.click(submit)
    await waitForText(view, `${content} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${field}[readonly]`)
    await expectNoElement(view, `${submit}`)
    expect(
      await view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${content} section`)}).textContent`,
      ),
    ).not.toContain("richtig")
  },
)

testStory(
  `${story}/GivingFeedback`,
  "reviewer sees locked response and can comment",
  async (view) => {
    await waitForText(view, content, "Gemeinsam füreinander einstehen.")
    await expectElement(view, `${content} textarea[readonly]`)
    await view.click(`${content} section button`)
    await expectElement(view, `${content} [role=textbox][aria-label="Rückmeldung"]`)
  },
)

testStory(
  `${story}/ViewingFeedback`,
  "released feedback and submitted answer remain read-only",
  async (view) => {
    await waitForText(view, content, "Danke für deine Gedanken!")
    await expectElement(view, `${content} textarea[readonly]`)
    await expectNoElement(view, `${content} section button`)
    await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(view, `${content} textarea[readonly]`)
    await waitForText(view, `${content} [role=status]`, "Danke für deine Antwort!")
  },
)
