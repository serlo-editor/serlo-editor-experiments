import { expect } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/multiple-choice/MultipleChoice/Default"
const authoring = '[data-editor-story-content] [aria-label="Inhalt bearbeiten"]'

testStory(
  story,
  "choice authors can insert and remove by keyboard and restore an option",
  async (view) => {
    const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
    const secondAnswer = `${authoring} [aria-label="Antwort 2"]`
    const correct = `${authoring} [aria-label="Antwort 2: Richtig"]`
    const secondValue = () =>
      view.evaluate<string>(`document.querySelector(${JSON.stringify(secondAnswer)}).textContent`)

    await waitForText(view, authoring, "Aufgabenstellung")
    await clickInView(view, `${authoring} label:has([aria-label="Antwort 2: Falsch"])`)
    await clickInView(view, firstAnswer)
    await view.press("Enter")
    await expectElement(view, `${secondAnswer}:focus`)
    expect(await secondValue()).toBe("")
    await view.press("Backspace")
    expect(await secondValue()).toBe("4")

    await clickInView(view, `${authoring} [aria-label="Antwort 2 löschen"]`)
    const undo = '[data-scroll-sync] [role="status"] button'
    await waitForText(view, undo, "Rückgängig machen")
    await clickInView(view, undo)
    expect(await secondValue()).toBe("4")
    await expectElement(view, `${correct}:checked`)
    await expectNoElement(view, undo)
  },
)

testStory(story, "choice authors add a formula to an answer that learners see", async (view) => {
  const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
  const firstCard = '[aria-label="Lernvorschau"] fieldset label:first-of-type'

  await waitForText(view, firstAnswer, "2")
  await clickInView(view, firstAnswer)
  await view.press("End")
  await view.type(" = ")
  await clickInView(view, `${authoring} li:first-child [aria-label="Formel"]`)
  await waitFor(view, `document.activeElement.matches("math-field")`)
  await view.type("x+1")
  await waitForText(view, `${firstCard} math`, "x+1")

  // Enter first leaves the formula, then adds the next answer
  await view.press("Enter")
  await expectElement(view, `${firstAnswer}:focus`)
  await view.press("Enter")
  await expectElement(view, `${authoring} [aria-label="Antwort 2"]:focus`)
  await waitForText(view, `${authoring} [aria-label="Antwort 3"]`, "4")
})

testStory(story, "choice authors add inline code to an answer that learners see", async (view) => {
  const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
  const code = `${authoring} li:first-child [aria-label="Inline-Code"]`

  await waitForText(view, firstAnswer, "2")
  await clickInView(view, firstAnswer)
  await view.press("End")
  await clickInView(view, code)
  await view.type("a[0]")
  await waitForText(view, '[aria-label="Lernvorschau"] fieldset label:first-of-type code', "a[0]")
  await expectElement(view, `${code}[aria-pressed="true"]`)
})

testStory(
  "blocks/single-choice/SingleChoice/Default",
  "learners see the feedback written for the option they chose",
  async (view) => {
    const preview = '[aria-label="Lernvorschau"]'

    await clickInView(view, `${authoring} li:first-child [aria-label="Feedback (optional)"]`)
    await waitFor(view, `document.activeElement?.matches(":popover-open textarea")`)
    await view.type("Fast!")
    await view.press("Escape")
    await clickInView(view, `${preview} fieldset label:first-of-type`)
    await clickInView(view, `${preview} footer button`)

    await waitForText(view, `${preview} section [role=status]`, "Fast!")
  },
)

testStory(story, "multiple choice offers no feedback per option", async (view) => {
  await waitForText(view, authoring, "Aufgabenstellung")
  await expectNoElement(view, `${authoring} [aria-label="Feedback (optional)"]`)
})
