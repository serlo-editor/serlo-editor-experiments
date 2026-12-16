import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  getStyle,
  setWidth,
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
  "authors toggle and highlight gaps without reassigning existing answers",
  async (view) => {
    await waitForText(view, `${textbox} strong`, "Hauptstadt")
    await click(`${preview} ${gap(1)}`)
    await view.type("Vorschau")
    await click(`[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(1)).toBe("")
    await click(`${content} ${gap(1)}`)
    await view.type("Mein Land")
    await click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 360)

    await selectWord()
    await click(`${toggle}[aria-pressed=false]:enabled`)
    await expectElement(view, `${toggle}[aria-pressed=true]`)
    await waitForText(
      view,
      `${textbox} strong [data-gap], ${textbox} [data-gap]:has(strong)`,
      "Hauptstadt",
    )
    expect(
      await getStyle(
        view,
        `${textbox} strong [data-gap], ${textbox} [data-gap]:has(strong)`,
        "background-color",
      ),
    ).toBe("rgb(244, 244, 255)")
    await expectElement(view, `${preview} ${gap(3)}`)
    await click(textbox)
    await view.evaluate(
      `getSelection().collapse(document.querySelector(${JSON.stringify(`${textbox} p`)}), 0)`,
    )
    await view.type("Heute: ")
    await waitForText(view, `${preview} p:has(input)`, "Heute: Die")

    await click(`[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(1)).toBe("")
    expect(await value(2)).toBe("Mein Land")
    await click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await selectWord()
    await click(`${toggle}[aria-pressed=true]:enabled`)
    await waitForText(view, `${preview} strong`, "Hauptstadt")
    await expectNoElement(view, `${preview} ${gap(3)}`)

    async function click(selector: string) {
      await view.scrollTo(selector, { block: "center" })
      await view.click(selector)
    }
    function value(index: number) {
      return view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${content} ${gap(index)}`)}).value`,
      )
    }
    async function selectWord() {
      await click(textbox)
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
    await setWidth(view, content, 300)
    await waitForText(view, `${content} h2`, "Geografie")
    await waitForText(view, `${content} strong`, "Hauptstadt")
    await expectNoElement(view, `${content} ${gap(3)}, ${content} [contenteditable=true]`)
    await expectElement(view, `${action}:disabled`)
    expect(await prose()).toBe("Die Hauptstadt von  ist .")

    await fill(1, "  cOsTa   RiCa  ")
    await click(`${action}:enabled`)
    await waitForText(view, `${content} [data-result=Richtig]`, "Richtig")
    await waitForText(view, `${content} [data-result=Fehlt]`, "Fehlt")
    await expectDescription(1, "Richtig")
    await expectDescription(2, "Fehlt")
    await expectNoElement(view, `${content} input:not([readonly])`)
    expect(await prose()).toBe("Die Hauptstadt von Richtig ist Fehlt.")

    await click(action)
    await fill(2, "san josé")
    await click(action)
    await waitForText(view, `${content} section [role=status]`, "Genau richtig!")
    await expectNoElement(view, `${content} input:not([readonly])`)

    await click(`[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectDescription(2, "Richtig")
    await expectElement(view, `${content} ${gap(1)}[readonly]`)
    await click(`[data-story-mode="${EditorMode.ViewingFeedback}"]`)
    await expectDescription(2, "Richtig")
    await expectElement(view, `${content} ${gap(2)}[readonly]`)

    function prose() {
      return view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${content} p:has(input)`)}).textContent`,
      )
    }
    async function fill(index: number, text: string) {
      await click(`${content} ${gap(index)}`)
      await view.type(text)
    }
    async function click(selector: string) {
      await view.scrollTo(selector, { block: "center" })
      await view.click(selector)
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
