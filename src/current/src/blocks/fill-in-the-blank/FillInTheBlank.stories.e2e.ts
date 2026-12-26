import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/fill-in-the-blank/FillInTheBlank/Authoring"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const textbox = `${authoring} [role="textbox"]`
const toggle = `${authoring} button[aria-label="Lücke"]`
const gap = (index: number) => `input[aria-label="Lücke ${index}"]`

testStory(
  story,
  "authors add and remove gaps without reassigning existing answers",
  async (view) => {
    const switchMode = (mode: EditorMode) => clickInView(view, `[data-story-mode="${mode}"]`)

    await switchMode(EditorMode.Answering)
    await clickInView(view, `${content} ${gap(1)}`)
    await view.type("Mein Land")
    await switchMode(EditorMode.EditingContent)

    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=false]:enabled`)
    await expectElement(view, `${preview} ${gap(3)}`)

    await switchMode(EditorMode.Answering)
    expect(await value(1)).toBe("")
    expect(await value(2)).toBe("Mein Land")

    await switchMode(EditorMode.EditingContent)
    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=true]:enabled`)
    await expectNoElement(view, `${preview} ${gap(3)}`)
    await switchMode(EditorMode.Answering)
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
