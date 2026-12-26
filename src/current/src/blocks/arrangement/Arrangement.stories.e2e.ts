import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  replaceText,
  setWidth,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet/OneExercise"
const content = "[data-editor-story-content]"
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  story,
  "preview follows edits and resets without replacing the learner's answer",
  async (view) => {
    const exercise = "[data-id=prime-exercise]"
    const action = `${preview} footer button`
    const learnerAnswer = `${content} ${exercise} label:nth-of-type(2) input`

    await clickInView(view, learnerAnswer)
    await clickInView(view, `[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 1000)
    await replaceText(
      view,
      `${content} [aria-label="Inhalt bearbeiten"] input[aria-label="Antwort 1"]`,
      "23",
    )
    await waitForText(view, `${preview} ${exercise} label`, "23")
    await expectNoElement(view, `${preview} ${exercise} input:checked`)

    await clickInView(view, `${preview} ${exercise} label:first-of-type`)
    await clickInView(view, action)
    await waitForText(view, action, "Weiter bearbeiten")
    await clickInView(view, `${content} button[aria-label="Vorschau zurücksetzen"]`)
    await waitForText(view, `${action}:disabled`, "Überprüfen")
    await expectNoElement(view, `${preview} ${exercise} input:checked`)
    await waitForText(view, `${preview} ${exercise} label`, "23")

    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(view, `${learnerAnswer}:checked:enabled`)
    await expectNoElement(view, `${content} ${exercise} label:first-of-type input:checked`)
  },
)
