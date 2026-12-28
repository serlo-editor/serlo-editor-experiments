import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  testStory,
  switchMode,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/fill-in-the-blank/FillInTheBlank/Default"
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
    await switchMode(view, EditorMode.Answering)
    await clickInView(view, `${content} ${gap(1)}`)
    await view.type("Mein Land")
    await switchMode(view, EditorMode.EditingContent)

    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=false]:enabled`)
    await expectElement(view, `${preview} ${gap(3)}`)

    await switchMode(view, EditorMode.Answering)
    expect(await value(1)).toBe("")
    expect(await value(2)).toBe("Mein Land")

    await switchMode(view, EditorMode.EditingContent)
    await selectWord()
    await clickInView(view, `${toggle}[aria-pressed=true]:enabled`)
    await expectNoElement(view, `${preview} ${gap(3)}`)
    await switchMode(view, EditorMode.Answering)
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

testStory(story, "authors can turn a word in a table cell into a gap", async (view) => {
  await clickInView(view, `${textbox} p`)
  await view.press("End")
  await clickInView(view, `${authoring} button[aria-label="Tabelle"]`)
  await expectElement(view, `${preview} table th`)
  await view.type("Paris")
  for (let i = 0; i < "Paris".length; i++) await view.press("ArrowLeft", { modifiers: ["Shift"] })
  await clickInView(view, `${toggle}[aria-pressed=false]:enabled`)
  await expectElement(view, `${preview} td ${gap(3)}`)

  await switchMode(view, EditorMode.Answering)
  await clickInView(view, `${content} td ${gap(3)}`)
  await view.type("Paris")
  await expectElement(view, `${content} td ${gap(3)}:focus`)
})

testStory(story, "authors add further correct answers to the gap at the cursor", async (view) => {
  const overlay = `${authoring} [role=group][aria-label="Weitere richtige Antworten"]`
  const answer = (index: number) =>
    `${overlay} input[aria-label="Weitere richtige Antwort ${index}"]`
  const add = `${overlay} > div > button`

  await clickInView(view, `${textbox} strong`)
  await expectNoElement(view, overlay)
  await clickInView(view, `${textbox} [data-gap-id=city]`)
  await clickInView(view, add)
  await expectElement(view, `${answer(1)}:focus`)
  await view.type("Cepe")
  for (let i = 0; i < 3; i++) await view.press("ArrowLeft")
  await view.type("h")
  await view.press("Enter")
  await expectElement(view, `${answer(2)}:focus`)
  await view.press("Escape")
  await expectElement(view, `${textbox}:focus`)
  await expectNoElement(view, answer(2))
  await expectElement(view, `${answer(1)}[value=Chepe]`)

  await switchMode(view, EditorMode.Answering)
  await clickInView(view, `${content} ${gap(1)}`)
  await view.type("Costa Rica")
  await clickInView(view, `${content} ${gap(2)}`)
  await view.type("chepe")
  await clickInView(view, `${content} footer button`)
  await expectElement(view, `${content} [data-result=Richtig] ${gap(2)}`)

  await switchMode(view, EditorMode.EditingContent)
  await clickInView(view, `${textbox} [data-gap-id=city]`)
  await clickInView(view, `${overlay} li button`)
  await expectNoElement(view, answer(1))
  await expectElement(view, `${textbox}:focus`)
})

testStory(
  story,
  "equivalent calculations count for a number until authors turn it off",
  async (view) => {
    const checkbox = `${authoring} [aria-label="Weitere richtige Antworten"] input[type=checkbox]`

    await clickInView(view, `${textbox} [data-gap-id=city]`)
    await expectNoElement(view, checkbox)
    await view.press("End")
    await view.type(" 12")
    for (let i = 0; i < 2; i++) await view.press("ArrowLeft", { modifiers: ["Shift"] })
    await view.evaluate(
      "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
    )
    await clickInView(view, `${toggle}[aria-pressed=false]:enabled`)
    await expectElement(view, `${checkbox}:checked`)

    await switchMode(view, EditorMode.Answering)
    await clickInView(view, `${content} ${gap(3)}`)
    await view.type("3 * 4")
    await clickInView(view, `${content} footer button`)
    await expectElement(view, `${content} [data-result=Richtig] ${gap(3)}`)

    await switchMode(view, EditorMode.EditingContent)
    await clickInView(view, `${textbox} [data-gap]:last-of-type`)
    await clickInView(view, checkbox)
    await expectElement(view, `${checkbox}:not(:checked)`)
  },
)
