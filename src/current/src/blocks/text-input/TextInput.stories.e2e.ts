import { expect } from "bun:test"

import {
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/text-input/TextInput"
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
  "authors edit accepted variants and preview does not expose them",
  async (view) => {
    await waitForText(view, author, "Richtige Antworten")
    await expectElement(view, `${author} [role=textbox]`)
    await expectElement(view, `${author} input[aria-label="Richtige Antwort 1"]`)
    await expectNoElement(view, `${preview} [aria-label="Richtige Antwort 1"]`)
    await view.click(`${author} fieldset button:has(svg.lucide-plus)`)
    await expectElement(view, `${author} input[aria-label="Richtige Antwort 4"]:focus`)
    await view.type("San José, Costa Rica")
    await view.click(`${author} button[aria-label="Richtige Antwort 4 löschen"]`)
    await expectNoElement(view, `${author} input[aria-label="Richtige Antwort 4"]`)
    await view.click(`${author} fieldset button:not(:has(svg))`)
    expect(
      await view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${author} input[aria-label="Richtige Antwort 4"]`)}).value`,
      ),
    ).toBe("San José, Costa Rica")
  },
)

testStory(
  `${story}/Answering`,
  "incorrect attempt retries and either normalized variant succeeds",
  async (view) => {
    const field = `${content} input[aria-label="Deine Antwort"]`
    const action = `${content} footer button`
    await waitForText(view, content, "Wie heißt die Hauptstadt von Costa Rica?")
    await expectElement(view, `${action}:disabled`)
    await expectNoElement(view, `${content} input[aria-label^="Richtige Antwort"]`)
    await enter(view, field, "San Juan")
    await view.click(action)
    await waitForText(
      view,
      `${content} section [role=status]`,
      "Deine Antwort ist noch nicht richtig.",
    )
    await expectElement(view, `${field}[readonly]`)
    await view.click(action)
    await expectElement(view, `${field}:not([readonly])`)
    await enter(view, field, "  SAN   JOSE  ")
    await view.click(action)
    await waitForText(view, `${content} section [role=status]`, "Genau richtig!")
    await expectElement(view, `${field}[readonly]`)
  },
)

testStory(
  `${story}/ViewingFeedback`,
  "review displays response and reviewer comment read-only",
  async (view) => {
    await waitForText(view, content, "Gut gemacht!")
    await expectElement(view, `${content} input[aria-label="Deine Antwort"][readonly]`)
    await expectNoElement(view, `${content} input[aria-label^="Richtige Antwort"]`)
  },
)
