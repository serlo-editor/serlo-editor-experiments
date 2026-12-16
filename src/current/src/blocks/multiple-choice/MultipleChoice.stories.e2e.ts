import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  getRect,
  getStyle,
  isBelow,
  setWidth,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/multiple-choice/MultipleChoice"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`

testStory(
  `${story}/Authoring`,
  "authoring keeps its controls usable at wide and narrow widths",
  async (view) => {
    const firstAnswer = `${authoring} [aria-label="Antwort 1"]`
    const secondAnswer = `${authoring} [aria-label="Antwort 2"]`
    const trash = `${authoring} [aria-label="Antwort 2 löschen"]`
    const right = `${authoring} [aria-label="Antwort 2: Richtig"]`
    await waitForText(view, authoring, "Aufgabenstellung")
    await waitForText(view, `${authoring} label:has(select)`, "Bearbeitungsmodus")
    await expectNoElement(view, `${authoring} [aria-label="Element bearbeiten"]`)
    await setWidth(view, content, 1000)
    const { width } = await getRect(view, secondAnswer)
    await clickInView(view, `${authoring} label:has([aria-label="Antwort 2: Falsch"])`)
    await expectElement(view, `${right}:checked`)
    expect((await getRect(view, secondAnswer)).width).toBe(width)

    await clickInView(view, firstAnswer)
    await view.press("Enter")
    await expectElement(view, `${secondAnswer}:focus`)
    await view.press("Backspace")
    await expectElement(view, `${right}:checked`)
    await expectElement(view, `${secondAnswer}:focus`)

    await clickInView(view, trash)
    const secondValue = () =>
      view.evaluate<string>(`document.querySelector(${JSON.stringify(secondAnswer)}).value`)
    expect(await secondValue()).toBe("7")
    await view.evaluate(
      `Array.from(document.querySelectorAll(${JSON.stringify(`${authoring} button`)})).find(b => b.textContent === 'Löschen rückgängig machen').focus()`,
    )
    await view.press("Enter")
    await expectElement(view, `${secondAnswer}:focus`)
    await expectElement(view, `${right}:checked`)
    expect(await secondValue()).toBe("4")

    await setWidth(view, content, 280)
    expect(
      await isBelow(
        view,
        `${authoring} label:has([aria-label="Antwort 2: Richtig"])`,
        secondAnswer,
      ),
    ).toBe(true)
  },
)

testStory(
  `${story}/Authoring`,
  "learner can select a card without an answer-key cue",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await waitForText(view, content, "Welche Zahlen sind Primzahlen?")
    await setWidth(view, content, 280)
    expect(
      await view.evaluate<number>(
        `document.querySelectorAll('${content} input[type=checkbox]').length`,
      ),
    ).toBe(3)
    await expectNoElement(view, `${content} input:checked`)
    const action = `${content} footer button`
    await waitForText(view, `${action}:disabled`, "Überprüfen")

    await view.evaluate(`document.querySelector('${content} input').focus()`)
    await view.press("Space")
    await expectElement(view, `${content} input:checked:focus`)
    const selectedCard = `${content} label:has(input:checked)`
    expect(await getStyle(view, selectedCard, "background-color")).toBe("rgb(244, 244, 255)")
    await expectElement(view, `${content} [role=status]:empty`)
    await expectNoElement(view, `${content} [role=textbox]`)
    await expectElement(view, `${action}:enabled`)
  },
)

testStory(
  `${story}/Authoring`,
  "teacher can format a comment without changing the reviewed response",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await view.click(`${content} label:nth-of-type(1)`)
    await view.click(`${content} label:nth-of-type(2)`)
    await switchMode(view, EditorMode.GivingFeedback)
    await waitForText(view, "[role=status]", "🐸 Das stimmt leider noch nicht ganz.")
    await expectNoElement(view, `${content} input:enabled`)
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll('${content} input'), input => getComputedStyle(input.closest('label')).backgroundColor)`,
      ),
    ).toEqual(["rgb(241, 252, 233)", "rgb(251, 240, 232)", "rgb(255, 255, 255)"])
    const textbox = `${content} [role=textbox][aria-label=Rückmeldung]`
    await clickInView(view, `${content} section button`)
    await expectElement(view, `${textbox}:focus`)
    await view.click(`${content} button[aria-label=Fett]`)
    await view.type("Schau dir die 4 noch einmal an.")

    await switchMode(view, EditorMode.ViewingFeedback)
    await waitForText(view, `${content} p strong`, "Schau dir die 4 noch einmal an.")
    await waitForText(view, "[role=status]", "🐸 Das stimmt leider noch nicht ganz.")
    await expectNoElement(view, textbox)
  },
)

testStory(
  `${story}/ViewingFeedback`,
  "released feedback shows both result and comment read-only",
  async (view) => {
    await waitForText(view, "[role=status]", "Genau richtig!")
    await waitForText(view, content, "Gut erkannt: Auch 2 ist eine Primzahl.")
    await waitForText(view, `${content} p strong`, "Gut erkannt:")
    await expectNoElement(view, `${content} [role=textbox], ${content} input:enabled`)
  },
)

async function switchMode(view: Bun.WebView, mode: EditorMode) {
  const button = `[data-story-mode="${mode}"]`
  await clickInView(view, button)
  await expectElement(view, `${button}[aria-pressed=true]`)
}

async function clickInView(view: Bun.WebView, selector: string) {
  await view.scrollTo(selector, { block: "center" })
  await view.click(selector)
}
