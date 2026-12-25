import { clickInView, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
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
