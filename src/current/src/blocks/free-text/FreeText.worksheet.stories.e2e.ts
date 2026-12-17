import {
  clickInView as click,
  expectElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const essay = '[data-id="essay-answer"]'

testStory(
  `${story}/MixedFreeText`,
  "manual submission does not block automatic worksheet check",
  async (view) => {
    await waitForText(view, `${content} ${essay}`, "Was bedeutet Solidarität")
    const field = `${content} ${essay} textarea`
    await click(view, field)
    await view.type("Einander helfen")
    await click(view, `${content} ${essay} button`)
    await waitForText(view, `${content} ${essay} [role=status]`, "Danke für deine Antwort!")
    await click(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await click(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await click(view, `${content} footer button`)
    await waitForText(view, `${content} [data-id="prime-exercise"] [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} ${essay} [role=status]`, "Danke für deine Antwort!")
  },
)

testStory(
  `${story}/FreeTextAuthoring`,
  "duplicated free text keeps its answer independent",
  async (view) => {
    await waitForText(view, `${author} ${essay}`, "Mindestlänge der Antwort")
    await click(view, `${author} ${essay} [aria-label="Element duplizieren"]`)
    const copy = `${preview} [data-id]:not([data-id="essay-answer"]):has(textarea[aria-label="Deine Antwort"])`
    await waitForText(view, copy, "Was bedeutet Solidarität")
    await click(view, `${preview} ${essay} textarea`)
    await view.type("Einander helfen")
    await click(view, `${preview} ${essay} button`)
    await waitForText(view, `${preview} ${essay} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${copy} textarea:not([readonly])`)
  },
)
