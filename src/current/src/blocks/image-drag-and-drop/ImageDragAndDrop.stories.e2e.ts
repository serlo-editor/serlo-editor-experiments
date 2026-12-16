import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { expectElement, setWidth, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/image-drag-and-drop/ImageDragAndDrop"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/Authoring`,
  "authors edit zones by keyboard and preview remains isolated",
  async (view) => {
    await view.click(`${author} button[aria-label="Zone 1 Kreis bearbeiten"]`)
    await view.click(`${author} input[type="number"]`)
    await view.press("ControlOrMeta+A")
    await view.type("22")
    const left = await view.evaluate<string>(
      `document.querySelector(${JSON.stringify(`${preview} button[aria-label="Zone 1: Kreis"]`)}).parentElement.style.left`,
    )
    expect(left).toBe("22%")
    await view.click(`${preview} [aria-label="Antworten"] button:first-child`)
    await view.click(`${preview} button[aria-label="Zone 1: Kreis"]`)
    await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(
      view,
      `${content} [aria-label="Antworten"] button:first-child:not([hidden])`,
    )
  },
)

testStory(
  `${story}/Answering`,
  "places several answers without dragging and checks read-only review",
  async (view) => {
    await expectElement(view, `${content} footer button:disabled`)
    for (const [index, zone] of [
      [1, "Kreis"],
      [2, "Kreis"],
      [3, "Quadrat"],
    ] as const) {
      await view.click(`${content} [aria-label="Antworten"] button:nth-child(${index})`)
      await view.click(`${content} button[aria-label="Zone ${zone === "Kreis" ? 1 : 2}: ${zone}"]`)
    }
    await expectElement(view, `${content} footer button:enabled`)
    await view.click(`${content} footer button`)
    await waitForText(view, `${content} section > p[role="status"]`, "Genau richtig!")
    await view.click(`[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectElement(view, `${content} button[aria-label="Zone 1: Kreis"]:disabled`)
  },
)

testStory(
  `${story}/Answering`,
  "percentage zones stay aligned in a narrow container",
  async (view) => {
    await setWidth(view, content, 320)
    const bounds = await view.evaluate<{
      targetLeft: number
      canvasLeft: number
      canvasWidth: number
    }>(
      `(() => { const target = document.querySelector(${JSON.stringify(`${content} button[aria-label="Zone 1: Kreis"]`)}).parentElement.getBoundingClientRect(); const canvas = document.querySelector(${JSON.stringify(`${content} button[aria-label="Zone 1: Kreis"]`)}).parentElement.parentElement.getBoundingClientRect(); return { targetLeft: target.left, canvasLeft: canvas.left, canvasWidth: canvas.width } })()`,
    )
    expect((bounds.targetLeft - bounds.canvasLeft) / bounds.canvasWidth).toBeCloseTo(0.12, 1)
  },
)
