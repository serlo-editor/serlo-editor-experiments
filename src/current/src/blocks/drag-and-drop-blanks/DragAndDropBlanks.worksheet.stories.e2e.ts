import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

import { insertElement } from "../worksheet/worksheet-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const drag = `${content} [data-id="drag-gaps"]`

testStory(
  `${story}/DragGapsAuthoring`,
  "worksheet picker inserts a new drag gap exercise",
  async (view) => {
    await insertElement(
      view,
      `${author} button[popovertarget]:has(svg.lucide-plus)`,
      "Lückentext (Drag & Drop)",
    )
    const count = await view.evaluate<number>(
      `document.querySelectorAll(${JSON.stringify(`${author} [data-id] fieldset`)}).length`,
    )
    expect(count).toBe(2)
  },
)

testStory(
  `${story}/MixedDragGaps`,
  "mixed exercises keep independent responses and review",
  async (view) => {
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${drag} [role="group"][aria-label="Antworten"] button:not([hidden])`)
    await expectElement(view, `${content} footer button:enabled`)
    await clickInView(view, `${content} footer button`)
    await waitForText(view, `${drag} [role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${content} [data-id="prime-exercise"] input:disabled`)
    await expectElement(view, `${drag} select[aria-label="Lücke 1"]:disabled`)
  },
)

testStory(
  `${story}/DragGapsAuthoring`,
  "duplicating rekeys gaps and distractors without copying a preview response",
  async (view) => {
    await clickInView(
      view,
      `${content} [aria-label="Lernvorschau"] [data-id="drag-gaps"] [role="group"][aria-label="Antworten"] button:not([hidden])`,
    )
    await clickInView(
      view,
      `${author} [data-id="drag-gaps"] [aria-label="Element bearbeiten"] button[aria-label="Element duplizieren"]`,
    )
    await expectElement(view, `${author} [data-id] fieldset`)
    const ids = await view.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(`${author} [data-id]`)})].filter(element => element.querySelector('fieldset')).map(element => element.getAttribute('data-id'))`,
    )
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
    const options = await view.evaluate<string[][]>(
      `[...document.querySelectorAll(${JSON.stringify(`${content} [aria-label="Lernvorschau"] select[aria-label="Lücke 1"]`)})].map(select => [...select.options].slice(1).map(option => option.value))`,
    )
    expect(options).toHaveLength(2)
    expect(options[0]).not.toEqual(options[1])
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    const values = await view.evaluate<string[]>(
      `[...document.querySelectorAll(${JSON.stringify(`${content} select[aria-label="Lücke 1"]`)})].map(select => select.value)`,
    )
    expect(values).toEqual(["", ""])
  },
)
