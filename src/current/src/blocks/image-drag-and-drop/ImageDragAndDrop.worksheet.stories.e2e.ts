import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const image = `${content} [data-id="image-exercise"]`

testStory(
  `${story}/MixedImage`,
  "mixed answers are independent and reviewed read-only",
  async (view) => {
    await view.click(`${content} [data-id="prime-exercise"] label:first-of-type`)
    await view.click(`${image} [aria-label="Antworten"] button:first-child`)
    await view.click(`${image} button[aria-label="Zone 1: Planeten"]`)
    await view.click(`${content} footer button`)
    await waitForText(view, `${image} section > p[role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${image} button[aria-label="Zone 1: Planeten"]:disabled`)
    await expectElement(view, `${content} [data-id="prime-exercise"] input:disabled`)
  },
)

testStory(
  `${story}/ImageAuthoring`,
  "picker inserts image exercise and duplication rekeys zones and chips",
  async (view) => {
    await view.click(`${author} button[popovertarget]:has(svg.lucide-plus)`)
    await view.click(`${author} [aria-label="Element auswählen"]:popover-open button:last-child`)
    const count = await view.evaluate<number>(
      `document.querySelectorAll(${JSON.stringify(`${author} input[type="url"]`)}).length`,
    )
    expect(count).toBe(2)
    await view.click(
      `${author} [data-id="image-exercise"] button[aria-label="Element duplizieren"]`,
    )
    const ids = await view.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(`${author} [data-id] input[type="url"]`)})].map(input => input.closest('[data-id]').getAttribute('data-id'))`,
    )
    expect(new Set(ids).size).toBe(3)
    await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(
      view,
      `${content} [aria-label="Antworten"] button:first-child:not([hidden])`,
    )
  },
)
