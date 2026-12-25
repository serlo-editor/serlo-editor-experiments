import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const drag = `${content} [data-id="drag-gaps"]`

testStory(
  `${story}/MixedDragGaps`,
  "mixed exercises keep independent responses and review",
  async (view) => {
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await clickInView(view, `${drag} [role="group"][aria-label="Antworten"] button:not([hidden])`)
    await clickInView(view, `${content} footer button`)

    await waitForText(
      view,
      `${content} [data-id="prime-exercise"] [role="status"]`,
      "Genau richtig!",
    )
    await waitForText(view, `${drag} [role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${content} [data-id="prime-exercise"] input:disabled`)
    await expectElement(view, `${drag} select[aria-label="Lücke 1"]:disabled`)
  },
)
