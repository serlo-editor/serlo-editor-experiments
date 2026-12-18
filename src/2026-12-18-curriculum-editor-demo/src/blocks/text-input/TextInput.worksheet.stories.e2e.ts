import { expect } from "bun:test"

import { clickInView, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const text = '[data-id="capital-answer"]'

testStory(
  `${story}/MixedTextInput`,
  "worksheet checks choice and text responses under separate IDs",
  async (view) => {
    await waitForText(view, `${content} ${text}`, "Wie heißt die Hauptstadt")
    const field = `${content} ${text} input[aria-label="Deine Antwort"]`
    await clickInView(view, field)
    await view.type("san josé")
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await clickInView(view, `${content} footer button`)
    await waitForText(view, `${content} ${text} [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} [data-id="prime-exercise"] [role=status]`, "Genau richtig!")
  },
)

testStory(
  `${story}/TextInputAuthoring`,
  "duplicated text inputs retain accepted answers but not another response",
  async (view) => {
    await waitForText(view, `${author} ${text}`, "Richtige Antworten")
    await clickInView(view, `${author} ${text} [aria-label="Element duplizieren"]`)

    const copy = `${preview} [data-id]:not([data-id="capital-answer"]):has(input[aria-label="Deine Antwort"])`
    await waitForText(view, copy, "Wie heißt die Hauptstadt")
    const answers = `${author} input[aria-label^="Richtige Antwort"]`
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(answers)}), input => input.value)`,
      ),
    ).toEqual(["San José", "San Jose", "", "San José", "San Jose", ""])

    await clickInView(view, `${preview} ${text} input[aria-label="Deine Antwort"]`)
    await view.type("San Jose")
    expect(
      await view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${copy} input[aria-label="Deine Antwort"]`)}).value`,
      ),
    ).toBe("")
  },
)
