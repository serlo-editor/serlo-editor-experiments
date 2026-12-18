import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/multiple-choice/MultipleChoice"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`

testStory(
  `${story}/Authoring`,
  "author can add, remove, and restore an answer with its correctness",
  async (view) => {
    const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
    const secondAnswer = `${authoring} [aria-label="Antwort 2"]`
    const right = `${authoring} [aria-label="Antwort 2: Richtig"]`
    const secondValue = () =>
      view.evaluate<string>(`document.querySelector(${JSON.stringify(secondAnswer)}).value`)

    await waitForText(view, authoring, "Aufgabenstellung")
    await clickInView(view, `${authoring} label:has([aria-label="Antwort 2: Falsch"])`)
    await expectElement(view, `${right}:checked`)

    await clickInView(view, firstAnswer)
    await view.press("Enter")
    await expectElement(view, `${secondAnswer}:focus`)
    await view.press("Backspace")
    expect(await secondValue()).toBe("4")
    await expectElement(view, `${right}:checked`)

    await clickInView(view, `${authoring} [aria-label="Antwort 2 löschen"]`)
    expect(await secondValue()).toBe("7")
    await view.evaluate(
      `Array.from(document.querySelectorAll(${JSON.stringify(`${authoring} button`)})).find(b => b.textContent === 'Löschen rückgängig machen').focus()`,
    )
    await view.press("Enter")
    expect(await secondValue()).toBe("4")
    await expectElement(view, `${right}:checked`)
  },
)

testStory(
  `${story}/Authoring`,
  "learner sees only filled answers and can check the correct selection",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await waitForText(view, content, "Welche Zahlen sind Primzahlen?")
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(`${content} fieldset label`)}), label => label.textContent.trim())`,
      ),
    ).toEqual(["2", "4", "7"])
    const action = `${content} footer button`
    await waitForText(view, `${action}:disabled`, "Überprüfen")

    await clickInView(view, `${content} fieldset label:nth-of-type(1)`)
    await clickInView(view, `${content} fieldset label:nth-of-type(3)`)
    await expectElement(view, `${action}:enabled`)
    await clickInView(view, action)

    await waitForText(view, `${content} [role=status]`, "Genau richtig!")
    await expectElement(view, `${content} fieldset input:checked:disabled`)
  },
)

testStory(
  `${story}/Authoring`,
  "teacher comments on an incorrect selection, which the learner reads without editing",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await clickInView(view, `${content} fieldset label:nth-of-type(1)`)
    await clickInView(view, `${content} fieldset label:nth-of-type(2)`)
    await switchMode(view, EditorMode.GivingFeedback)
    await waitForText(view, `${content} [role=status]`, "Das stimmt leider noch nicht ganz.")
    await waitForText(view, `${content} fieldset label:nth-of-type(2)`, "Falsch")
    await expectElement(view, `${content} fieldset label:nth-of-type(2) input:checked:disabled`)

    const textbox = `${content} [role=textbox][aria-label=Rückmeldung]`
    await clickInView(view, `${content} section button`)
    await view.click(`${content} button[aria-label=Fett]`)
    await view.type("Schau dir die 4 noch einmal an.")

    await switchMode(view, EditorMode.ViewingFeedback)
    await waitForText(view, `${content} p strong`, "Schau dir die 4 noch einmal an.")
    await expectNoElement(view, textbox)
    await expectElement(view, `${content} fieldset label:nth-of-type(2) input:checked:disabled`)
  },
)

async function switchMode(view: Bun.WebView, mode: EditorMode) {
  const button = `[data-story-mode="${mode}"]`
  await clickInView(view, button)
  await expectElement(view, `${button}[aria-pressed=true]`)
}
