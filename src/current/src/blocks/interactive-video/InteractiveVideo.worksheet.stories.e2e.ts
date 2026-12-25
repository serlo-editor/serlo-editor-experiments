import {
  clickInView as click,
  expectElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

import { loadVideo } from "./video-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"

testStory(
  `${story}/MixedVideo`,
  "checking a nested marker never checks its worksheet siblings",
  async (view) => {
    const video = `${content} [data-id="video-one"]`
    const prime = `${content} [data-id="prime-exercise"]`
    await loadVideo(view, `${video} video`)
    await click(view, `${video} [aria-label="Pflichtfrage bei 0:03"]`)
    await click(view, `${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await click(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await expectElement(view, `${content} footer button:disabled`)
    await click(view, `${prime} label:first-of-type`)
    await expectElement(view, `${content} footer button:not(:disabled)`)
  },
)
