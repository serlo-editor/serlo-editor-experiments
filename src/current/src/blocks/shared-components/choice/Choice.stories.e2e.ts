import { expect } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/multiple-choice/MultipleChoice/Authoring"
const authoring = '[data-editor-story-content] [aria-label="Inhalt bearbeiten"]'

testStory(
  story,
  "choice authors can insert and remove by keyboard and restore an option",
  async (view) => {
    const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
    const secondAnswer = `${authoring} [aria-label="Antwort 2"]`
    const correct = `${authoring} [aria-label="Antwort 2: Richtig"]`
    const secondValue = () =>
      view.evaluate<string>(`document.querySelector(${JSON.stringify(secondAnswer)}).value`)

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
