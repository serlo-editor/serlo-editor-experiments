import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  getRect,
  setWidth,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/Mixed`,
  "authors can insert, move and delete worksheet blocks",
  async (view) => {
    const picker = `${authoring} [aria-label="Element auswählen"]:popover-open`
    const order = () =>
      view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(`${preview} [data-id]`)}), block => block.textContent.trim())`,
      )

    await clickInView(view, `[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 1000)
    await waitForText(view, preview, "Eine Primzahl")
    const [intro, exercise] = await order()
    if (!intro || !exercise) throw new Error("Missing initial worksheet blocks")
    const add = `${authoring} button[popovertarget]:not([aria-label])`
    await view.click(add)
    await view.click(`${picker} button:first-child`)
    const textbox = `${authoring} [role=textbox]:focus`
    await expectElement(view, textbox)
    const pane = await getRect(view, authoring)
    const target = await getRect(view, textbox)
    expect(target.top).toBeGreaterThanOrEqual(pane.top)
    expect(target.bottom).toBeLessThanOrEqual(pane.bottom)
    await view.type("Neuer Text")
    await waitForText(view, preview, "Neuer Text")
    expect(await order()).toEqual(["Neuer Text", intro, exercise])

    const card = `${authoring} [data-id=prime-exercise]`
    await clickInView(view, `${card} [aria-label="Nach oben verschieben"]`)
    await waitForText(view, `${preview} [data-id]:nth-child(2)`, "Welche Zahlen")
    expect(await order()).toEqual(["Neuer Text", exercise, intro])

    await clickInView(view, `${card} [aria-label="Element löschen"]`)
    await view.click(
      `${card} [aria-label="Element wirklich löschen?"]:popover-open button:last-child`,
    )
    await expectNoElement(view, `${preview} [data-id=prime-exercise]`)
    expect(await order()).toEqual(["Neuer Text", intro])
  },
)

testStory(
  `${story}/MixedChoices`,
  "duplicated exercises keep independent responses and feedback",
  async (view) => {
    const original = "[data-id=addition]"
    const copy = "[data-id]:not([data-id=addition]):has(section input[type=radio])"
    const radio = (item: string, index: number) =>
      `${content} ${item} label:nth-of-type(${index}) input[type=radio]`
    const switchMode = (mode: EditorMode) => clickInView(view, `[data-story-mode="${mode}"]`)

    await clickInView(view, radio(original, 2))
    await switchMode(EditorMode.EditingContent)
    await clickInView(view, `${authoring} ${original} [aria-label="Element duplizieren"]`)
    await waitForText(view, `${preview} ${copy}`, "Wie viel ist 2 + 3?")
    await switchMode(EditorMode.Answering)
    await expectElement(view, `${radio(original, 2)}:checked`)
    await expectNoElement(view, `${content} ${copy} input:checked`)

    await clickInView(view, radio(copy, 1))
    await expectElement(view, `${radio(original, 2)}:checked`)
    await clickInView(view, `${content} footer button`)
    await waitForText(view, `${content} ${original} [role=status]`, "Genau richtig!")
    await waitForText(
      view,
      `${content} ${copy} [role=status]`,
      "Das stimmt leider noch nicht ganz.",
    )
  },
)

testStory(
  `${story}/LongAuthoring`,
  "typing in rich text keeps the authoring scroll position",
  async (view) => {
    const item = '[data-id="text-5"]'
    const textbox = `${authoring} ${item} [role="textbox"]`
    const scrollTop = () =>
      view.evaluate<number>(`new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      resolve(document.querySelector(${JSON.stringify(authoring)}).scrollTop)
    }))
  })`)

    await setWidth(view, content, 1000)
    await waitForText(view, `${preview} ${item}`, "Eine Primzahl")
    await clickInView(view, textbox)
    await view.press("End")
    const before = await scrollTop()
    expect(before).toBeGreaterThan(0)

    await view.type(" Test")
    await waitForText(view, `${preview} ${item}`, "Teiler. Test")
    expect(Math.abs((await scrollTop()) - before)).toBeLessThanOrEqual(1)
  },
)
