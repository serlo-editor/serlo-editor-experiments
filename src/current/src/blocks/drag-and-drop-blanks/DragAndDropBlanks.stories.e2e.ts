import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/drag-and-drop-blanks/DragAndDropBlanks"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const gap = (index: number) => `${content} select[aria-label="Lücke ${index}"]`
const action = `${content} footer button`

testStory(
  `${story}/Authoring`,
  "authors edit distractors while the learner preview stays isolated",
  async (view) => {
    await waitForText(view, `${author} fieldset`, "Falsche Antworten")
    await clickInView(view, `${author} input[aria-label="Falsche Antwort"]`)
    await view.type("Maus")
    await clickInView(view, `${author} button[aria-label="Antwort hinzufügen"]`)
    await waitForText(view, `${preview} [role="group"][aria-label="Antworten"]`, "Maus")
    await clickInView(view, `${author} button[aria-label="Maus entfernen"]`)
    expect(
      await view.evaluate<boolean>(
        `[...document.querySelectorAll(${JSON.stringify(`${preview} [role="group"][aria-label="Antworten"] button`)})].some(button => button.textContent === "Maus")`,
      ),
    ).toBe(false)
    await clickInView(view, `${author} input[aria-label="Falsche Antwort"]`)
    await view.type("Maus")
    await clickInView(view, `${author} button[aria-label="Antwort hinzufügen"]`)
    await waitForText(view, `${preview} [role="group"][aria-label="Antworten"]`, "Maus")
    await clickInView(
      view,
      `${preview} [role="group"][aria-label="Antworten"] button:not([hidden])`,
    )
    expect(
      await view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${preview} select[aria-label="Lücke 1"]`)}).value`,
      ),
    ).not.toBe("")
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    expect(
      await view.evaluate<string>(`document.querySelector(${JSON.stringify(gap(1))}).value`),
    ).toBe("")
  },
)

testStory(
  `${story}/Answering`,
  "duplicate labels can be placed without dragging, checked and reviewed",
  async (view) => {
    await expectElement(view, `${action}:disabled`)
    expect(
      await view.evaluate<string>(`document.querySelector(${JSON.stringify(gap(1))}).value`),
    ).toBe("")
    await view.evaluate(
      `[...document.querySelectorAll(${JSON.stringify(`${content} [role="group"][aria-label="Antworten"] button:not([hidden])`)})].find(button => button.textContent === "Hund").click()`,
    )
    await expectElement(view, `${action}:enabled`)
    await view.evaluate(
      `[...document.querySelectorAll(${JSON.stringify(`${content} [role="group"][aria-label="Antworten"] button:not([hidden])`)})].find(button => button.textContent === "Hund").click()`,
    )
    await clickInView(view, action)
    await waitForText(view, `${content} [role="status"]`, "Genau richtig!")
    await clickInView(view, `[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectElement(view, `${gap(1)}:disabled`)
    await expectElement(view, `${gap(2)}:disabled`)
  },
)
