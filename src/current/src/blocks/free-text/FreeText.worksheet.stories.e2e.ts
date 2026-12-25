import { clickInView as click, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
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
