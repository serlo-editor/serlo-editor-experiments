import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  isBelow,
  setWidth,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/single-choice/SingleChoice"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/Authoring`,
  "marking and restoring options preserves one solution",
  async (view) => {
    const mark = (row: number) => `${authoring} li:nth-child(${row}) input[type=radio]`
    const markLabel = (row: number) =>
      `${authoring} li:nth-child(${row}) label:has(input[type=radio])`
    const remove = (row: number) => `${authoring} [aria-label="Antwort ${row} löschen"]`
    const action = `${preview} footer button`
    await setWidth(view, content, 1000)
    await expectElement(view, `${mark(2)}:checked`)
    await clickInView(view, markLabel(1))
    await expectElement(view, `${mark(1)}[aria-label="Antwort 1: Richtig"]:checked`)
    await expectElement(view, `${mark(2)}[aria-label="Antwort 2: Falsch"]:not(:checked)`)

    await clickInView(view, remove(1))
    await clickInView(view, `${preview} label:has(input[value=five])`)
    await expectElement(view, `${preview} input[value=five]:checked`)
    await expectElement(view, `${action}:disabled`)
    await clickInView(view, `${markLabel(1)}:has(input:not(:checked))`)
    const undo = `${authoring} fieldset button:last-child:not(:has(svg))`
    await clickInView(view, undo)
    await expectElement(view, `${mark(1)}[aria-label="Antwort 1: Falsch"]:not(:checked)`)
    await expectElement(view, `${mark(2)}[aria-label="Antwort 2: Richtig"]:checked`)

    const add = `${authoring} button:has(svg.lucide-plus)`
    await view.evaluate(`document.querySelector(${JSON.stringify(add)}).focus()`)
    await view.press("Enter")
    await expectElement(view, `${authoring} [aria-label="Antwort 4"]:focus`)
    await view.type("6")
    await waitForText(view, `${preview} label:has(input[type=radio]):last-child`, "6")
    await setWidth(view, content, 280)
    expect(await isBelow(view, markLabel(1), `${authoring} [aria-label="Antwort 1"]`)).toBe(true)
  },
)

testStory(
  `${story}/Answering`,
  "radio selection replaces the answer and review marks only that response",
  async (view) => {
    const four = `${content} input[value=four]`
    const five = `${content} input[value=five]`
    const action = `${content} footer button`
    const result = `${content} section [role=status]`
    await setWidth(view, content, 280)
    await expectElement(view, `${action}:disabled`)
    await expectNoElement(view, `${content} input[value=draft]`)
    await view.click(five)
    await view.press("ArrowUp")
    await expectElement(view, `${four}:checked:focus`)
    await expectElement(view, `${five}:not(:checked)`)
    await expectNoElement(view, `${content} [data-result]`)

    await clickInView(view, action)
    await waitForText(view, result, "🐸 Das stimmt leider noch nicht ganz.")
    await expectElement(
      view,
      `${content} label[data-result=Falsch] input[value=four]:checked:disabled`,
    )
    await expectNoElement(view, `${content} label[data-result]:has(input[value=five])`)
    await expectNoElement(view, `${content} input[type=radio]:enabled`)

    await clickInView(view, action)
    await expectElement(view, `${four}:checked:enabled`)
    await clickInView(view, five)
    await clickInView(view, action)
    await waitForText(view, result, "Genau richtig!")
    await expectElement(view, `${five}:checked:disabled`)
    await expectElement(view, `${four}:not(:checked):disabled`)
  },
)

testStory(
  `${story}/Answering`,
  "reviewers can write a comment without changing the radio response",
  async (view) => {
    const five = `${content} input[value=five]`
    await view.click(five)
    await clickInView(view, `[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectElement(view, `${five}:checked:disabled`)
    await clickInView(view, `${content} section button`)
    const comment = `${content} [role=textbox][aria-label=Rückmeldung]`
    await expectElement(view, `${comment}:focus`)
    await view.type("Gut gerechnet.")
    await clickInView(view, `[data-story-mode="${EditorMode.ViewingFeedback}"]`)
    await waitForText(view, content, "Gut gerechnet.")
    await expectElement(view, `${five}:checked:disabled`)
    await expectNoElement(view, comment)
  },
)
