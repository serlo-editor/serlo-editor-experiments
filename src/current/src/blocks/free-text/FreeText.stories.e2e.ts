import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  replaceText,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/free-text/FreeText"
const content = "[data-editor-story-content]"

testStory(
  `${story}/Answering`,
  "a response meeting the trimmed minimum can be submitted once and stays locked",
  async (view) => {
    const field = `${content} textarea[aria-label="Deine Antwort"]`
    const submit = `${content} section button`
    await waitForText(view, content, "Was bedeutet Solidarität")
    await replaceText(view, field, "   ")
    await expectElement(view, `${submit}:disabled`)
    await replaceText(view, field, "  Hallo  ")
    await waitForText(view, content, "Noch 5 Zeichen")
    await expectElement(view, `${submit}:disabled`)
    await replaceText(view, field, "  Guten Morgen  ")
    await expectElement(view, `${submit}:not(:disabled)`)

    await clickInView(view, submit)
    await waitForText(view, `${content} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${field}[readonly]`)
    await expectNoElement(view, submit)
  },
)

testStory(
  `${story}/GivingFeedback`,
  "reviewer can comment on a locked response and learner sees released feedback",
  async (view) => {
    await waitForText(view, content, "Gemeinsam füreinander einstehen.")
    await expectElement(view, `${content} textarea[readonly]`)
    await clickInView(view, `${content} section button`)
    const comment = `${content} [role=textbox][aria-label="Rückmeldung"]`
    await expectElement(view, `${comment}:focus`)
    await view.type("Danke für deine Gedanken!")

    await clickInView(view, `[data-story-mode="${EditorMode.ViewingFeedback}"]`)
    await waitForText(view, content, "Danke für deine Gedanken!")
    await expectNoElement(view, comment)
    await expectElement(view, `${content} textarea[readonly]`)

    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await waitForText(view, `${content} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${content} textarea[readonly]`)
  },
)
