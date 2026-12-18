import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/fill-in-the-blank/FillInTheBlank"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const textbox = `${authoring} [role="textbox"]`
const toggle = `${authoring} button[aria-label="Lücke"]`
const gap = (index: number) => `input[aria-label="Lücke ${index}"]`
const action = `${content} footer button`

testStory(
  `${story}/Authoring`,
  "authors add and remove gaps without reassigning existing answers",
  async (view) => {
    await waitForText(view, `${textbox} strong`, "Hauptstadt")
    await clickInView(view, `${preview} ${gap(1)}`)
    await view.type("Vorschau")
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(1)).toBe("")
    await clickInView(view, `${content} ${gap(1)}`)
    await view.type("Mein Land")
    await clickInView(view, `[data-story-mode="${EditorMode.EditingContent}"]`)

    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=false]:enabled`)
    await expectElement(view, `${preview} ${gap(3)}`)

    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(1)).toBe("")
    expect(await value(2)).toBe("Mein Land")

    await clickInView(view, `[data-story-mode="${EditorMode.EditingContent}"]`)
    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=true]:enabled`)
    await expectNoElement(view, `${preview} ${gap(3)}`)
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(1)).toBe("Mein Land")

    function value(index: number) {
      return view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${content} ${gap(index)}`)}).value`,
      )
    }
    async function selectWord() {
      await clickInView(view, textbox)
      await view.evaluate(`(() => {
      const word = document.querySelector(${JSON.stringify(`${textbox} strong`)})
      const range = document.createRange()
      range.selectNodeContents(word)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    })()`)
      await view.evaluate(
        "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
      )
    }
  },
)

testStory(
  `${story}/Answering`,
  "learners check and review multiple gaps without seeing solutions",
  async (view) => {
    await waitForText(view, `${content} h2`, "Geografie")
    await expectElement(view, `${action}:disabled`)

    await fill(1, "  cOsTa   RiCa  ")
    await clickInView(view, `${action}:enabled`)
    await waitForText(view, `${content} small`, "Richtig")
    await expectDescription(1, "Richtig")
    await expectDescription(2, "Fehlt")
    await expectElement(view, `${content} ${gap(2)}[readonly]`)
    expect(await prose()).not.toContain("San José")

    await clickInView(view, action)
    await fill(2, "san josé")
    await clickInView(view, action)
    await waitForText(view, `${content} section [role=status]`, "Genau richtig!")

    await clickInView(view, `[data-story-mode="${EditorMode.ViewingFeedback}"]`)
    await expectDescription(1, "Richtig")
    await expectDescription(2, "Richtig")
    await expectElement(view, `${content} ${gap(2)}[readonly]`)

    function prose() {
      return view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${content} p:has(input)`)}).textContent`,
      )
    }
    async function fill(index: number, text: string) {
      await clickInView(view, `${content} ${gap(index)}`)
      await view.type(text)
    }
    async function expectDescription(index: number, result: string) {
      expect(
        await view.evaluate<string>(`(() => {
      const input = document.querySelector(${JSON.stringify(`${content} ${gap(index)}`)})
      return document.getElementById(input.getAttribute('aria-describedby'))?.textContent
    })()`),
      ).toBe(result)
    }
  },
)
