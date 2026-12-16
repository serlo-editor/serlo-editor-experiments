import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const text = '[data-id="capital-answer"]'

async function click(view: Parameters<Parameters<typeof testStory>[2]>[0], selector: string) {
  await view.scrollTo(selector, { block: "center" })
  await view.click(selector)
}

testStory(
  `${story}/MixedTextInput`,
  "worksheet checks choice and text responses under separate IDs",
  async (view) => {
    await waitForText(view, `${content} ${text}`, "Wie heißt die Hauptstadt")
    const field = `${content} ${text} input[aria-label="Deine Antwort"]`
    await click(view, field)
    await view.type("san josé")
    await click(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await click(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await click(view, `${content} footer button`)
    await waitForText(view, `${content} ${text} [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} [data-id="prime-exercise"] [role=status]`, "Genau richtig!")
  },
)

testStory(
  `${story}/TextInputAuthoring`,
  "worksheet insertion and duplication preserve keys without copying attempts",
  async (view) => {
    await waitForText(view, `${author} ${text}`, "Richtige Antworten")
    await click(view, `${author} ${text} [aria-label="Element duplizieren"]`)
    const copy = `${preview} [data-id]:not([data-id="capital-answer"]):has(input[aria-label="Deine Antwort"])`
    await waitForText(view, copy, "Wie heißt die Hauptstadt")
    await expectElement(view, `${copy} input[aria-label="Deine Antwort"]`)
    await expectNoElement(view, `${copy} input[aria-label^="Richtige Antwort"]`)
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(`${author} input[aria-label="Richtige Antwort 1"]`)}), input => input.value)`,
      ),
    ).toEqual(["San José", "San José"])
    await click(view, `${preview} ${text} input[aria-label="Deine Antwort"]`)
    await view.type("San Jose")
    expect(
      await view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${copy} input[aria-label="Deine Antwort"]`)}).value`,
      ),
    ).toBe("")
    await click(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectNoElement(view, `${content} input[aria-label="Deine Antwort"]:not([value=""])`)
  },
)
