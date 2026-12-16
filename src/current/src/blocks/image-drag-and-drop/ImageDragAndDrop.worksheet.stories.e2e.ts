import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

import { insertElement } from "../worksheet/worksheet-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const image = `${content} [data-id="image-exercise"]`

testStory(
  `${story}/MixedImage`,
  "mixed answers are independent and reviewed read-only",
  async (view) => {
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${image} [aria-label="Antworten"] button:first-child`)
    await clickInView(view, `${image} button[aria-label="Zone 1: Planeten"]`)
    await clickInView(view, `${content} footer button`)
    await waitForText(view, `${image} section > p[role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${image} button[aria-label="Zone 1: Planeten"]:disabled`)
    await expectElement(view, `${content} [data-id="prime-exercise"] input:disabled`)
  },
)

testStory(
  `${story}/ImageAuthoring`,
  "picker inserts image exercise and duplication rekeys zones and chips",
  async (view) => {
    await insertElement(
      view,
      `${author} button[popovertarget]:has(svg.lucide-plus)`,
      "Drag & Drop Bild",
    )
    const count = await view.evaluate<number>(
      `document.querySelectorAll(${JSON.stringify(`${author} input[type="url"]`)}).length`,
    )
    expect(count).toBe(2)
    await clickInView(
      view,
      `${author} [data-id="image-exercise"] button[aria-label="Element duplizieren"]`,
    )
    const ids = await view.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(`${author} [data-id] input[type="url"]`)})].map(input => input.closest('[data-id]').getAttribute('data-id'))`,
    )
    expect(new Set(ids).size).toBe(3)
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(
      view,
      `${content} [aria-label="Antworten"] button:first-child:not([hidden])`,
    )
  },
)
