import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { hasElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/multiple-choice/MultipleChoice"
const content = "[data-editor-story-content]"

testStory(
  `${story}/Authoring`,
  "authoring keeps its controls usable at wide and narrow widths",
  async (view) => {
    const firstAnswer = '[aria-label="Antwort 1"]'
    const secondAnswer = '[aria-label="Antwort 2"]'
    const trash = '[aria-label="Antwort 2 löschen"]'
    const right = '[aria-label="Antwort 2: Richtig"]'
    const wrong = '[aria-label="Antwort 2: Falsch"]'
    const fieldWidth = () =>
      view.evaluate<number>(
        `document.querySelector('${secondAnswer}').getBoundingClientRect().width`,
      )

    await waitForText(view, content, "Aufgabenstellung")
    const width = await fieldWidth()
    await view.click(wrong)
    expect(await hasElement(view, `${right}:checked`)).toBe(true)
    expect(await fieldWidth()).toBe(width)

    await view.evaluate(`document.querySelector('${content}').style.width = '280px'`)
    expect(
      await view.evaluate<boolean>(`(() => {
    const field = document.querySelector('${secondAnswer}').getBoundingClientRect();
    const checkbox = document.querySelector('${right}').getBoundingClientRect();
    return checkbox.top >= field.bottom;
  })()`),
    ).toBe(true)

    await view.click(firstAnswer)
    await view.press("Enter")
    expect(await hasElement(view, `${secondAnswer}:focus`)).toBe(true)
    await view.press("Backspace")
    expect(await hasElement(view, `${right}:checked`)).toBe(true)
    expect(await hasElement(view, `${secondAnswer}:focus`)).toBe(true)

    await view.click(trash)
    const secondValue = () =>
      view.evaluate<string>(`document.querySelector('${secondAnswer}').value`)
    expect(await secondValue()).toBe("7")
    await view.evaluate(
      `Array.from(document.querySelectorAll('${content} button')).find(b => b.textContent === 'Löschen rückgängig machen').focus()`,
    )
    await view.press("Enter")
    expect(await hasElement(view, `${secondAnswer}:focus`)).toBe(true)
    expect(await hasElement(view, `${right}:checked`)).toBe(true)
    expect(await secondValue()).toBe("4")
  },
)

testStory(
  `${story}/Authoring`,
  "learner can select a card without an answer-key cue",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await waitForText(view, content, "Welche Zahlen sind Primzahlen?")
    await view.evaluate(`document.querySelector('${content}').style.width = '280px'`)
    expect(
      await view.evaluate<number>(
        `document.querySelectorAll('${content} input[type=checkbox]').length`,
      ),
    ).toBe(3)
    expect(await hasElement(view, `${content} input:checked`)).toBe(false)

    await view.evaluate(`document.querySelector('${content} input').focus()`)
    await view.press("Space")
    expect(await hasElement(view, `${content} input:checked:focus`)).toBe(true)
    expect(
      await view.evaluate<string>(
        `getComputedStyle(document.querySelector('${content} input:checked').closest('label')).backgroundColor`,
      ),
    ).toBe("rgb(244, 244, 255)")
    expect(await hasElement(view, `${content} [role=status]:empty`)).toBe(true)
    expect(await hasElement(view, `${content} [role=textbox], ${content} button`)).toBe(false)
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
    await waitForText(view, "[role=status]", "Deine Auswahl ist noch nicht ganz richtig.")
    expect(await hasElement(view, `${content} input:enabled`)).toBe(false)
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll('${content} input'), input => getComputedStyle(input.closest('label')).backgroundColor)`,
      ),
    ).toEqual(["rgb(241, 252, 233)", "rgb(251, 240, 232)", "rgb(255, 255, 255)"])
    const textbox = `${content} [role=textbox][aria-label=Rückmeldung]`
    await clickInView(view, `${content} section button`)
    expect(await hasElement(view, `${textbox}:focus`)).toBe(true)
    await view.click(`${content} button[aria-label=Fett]`)
    await view.type("Schau dir die 4 noch einmal an.")

    await switchMode(view, EditorMode.ViewingFeedback)
    await waitForText(view, `${content} p strong`, "Schau dir die 4 noch einmal an.")
    await waitForText(view, "[role=status]", "Deine Auswahl ist noch nicht ganz richtig.")
    expect(await hasElement(view, textbox)).toBe(false)
  },
)

testStory(
  `${story}/ViewingFeedback`,
  "released feedback shows both result and comment read-only",
  async (view) => {
    await waitForText(view, "[role=status]", "Genau richtig!")
    await waitForText(view, content, "Gut erkannt: Auch 2 ist eine Primzahl.")
    await waitForText(view, `${content} p strong`, "Gut erkannt:")
    expect(await hasElement(view, `${content} [role=textbox], ${content} input:enabled`)).toBe(
      false,
    )
  },
)

async function switchMode(view: Bun.WebView, mode: EditorMode) {
  const button = `[data-story-mode="${mode}"]`
  await clickInView(view, button)
  expect(await hasElement(view, `${button}[aria-pressed=true]`)).toBe(true)
}

async function clickInView(view: Bun.WebView, selector: string) {
  await view.evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView()`)
  await view.click(selector)
}
