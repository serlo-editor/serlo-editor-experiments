import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/free-text/FreeText/GivingFeedback"
const content = "[data-editor-story-content]"

testStory(
  story,
  "reviewers write formatted feedback that learners can read but not edit",
  async (view) => {
    await waitForText(view, content, "Gemeinsam füreinander einstehen.")
    await clickInView(view, `${content} section button`)
    const comment = `${content} [role=textbox][aria-label="Rückmeldung"]`
    await expectElement(view, `${comment}:focus`)
    await clickInView(view, `${content} button[aria-label="Fett"]`)
    await view.type("Danke für deine Gedanken!")

    await clickInView(view, `[data-story-mode="${EditorMode.ViewingFeedback}"]`)
    await waitForText(view, `${content} p strong`, "Danke für deine Gedanken!")
    await expectNoElement(view, comment)
    await expectElement(view, `${content} textarea[readonly]`)
  },
)
