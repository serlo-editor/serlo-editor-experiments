import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const image = `${content} [data-id="image-exercise"]`

testStory(
  `${story}/MixedImage`,
  "correct choices and incomplete image placement receive separate review",
  async (view) => {
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await clickInView(view, `${image} [aria-label="Antworten"] button:first-child`)
    await clickInView(view, `${image} button[aria-label="Zone 1: Planeten"]`)
    await clickInView(view, `${content} footer button`)

    await waitForText(
      view,
      `${content} [data-id="prime-exercise"] [role="status"]`,
      "Genau richtig!",
    )
    await waitForText(view, `${image} section > p[role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${image} button[aria-label="Zone 1: Planeten"]:disabled`)
  },
)
