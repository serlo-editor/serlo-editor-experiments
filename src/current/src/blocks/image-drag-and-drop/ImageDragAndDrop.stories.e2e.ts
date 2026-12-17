import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  replaceText,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/image-drag-and-drop/ImageDragAndDrop"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/Authoring`,
  "authors edit zones by keyboard and preview remains isolated",
  async (view) => {
    await clickInView(view, `${author} button[aria-label="Zone 1 Planeten bearbeiten"]`)
    await replaceText(view, `${author} input[aria-label="Titel der Zone"]`, "Monde")
    await expectElement(view, `${preview} button[aria-label="Zone 1: Monde"]`)
    await clickInView(view, `${preview} [aria-label="Antworten"] button:first-child`)
    await clickInView(view, `${preview} button[aria-label="Zone 1: Monde"]`)
    await expectElement(view, `${preview} button[aria-label="Erde aus Zone 1 zurücklegen"]`)
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(
      view,
      `${content} [aria-label="Antworten"] button:first-child:not([hidden])`,
    )
  },
)

testStory(
  `${story}/Authoring`,
  "places several answers without dragging and checks read-only review",
  async (view) => {
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(view, `${content} footer button:disabled`)
    for (const [index, zone] of [
      [1, "1: Planeten"],
      [2, "1: Planeten"],
      [3, "2: Stern"],
    ] as const) {
      await clickInView(view, `${content} [aria-label="Antworten"] button:nth-child(${index})`)
      await clickInView(view, `${content} button[aria-label="Zone ${zone}"]`)
    }
    await expectElement(view, `${content} footer button:enabled`)
    await clickInView(view, `${content} footer button`)
    await waitForText(view, `${content} section > p[role="status"]`, "Genau richtig!")
    await clickInView(view, `[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectElement(view, `${content} button[aria-label="Zone 1: Planeten"]:disabled`)
  },
)
