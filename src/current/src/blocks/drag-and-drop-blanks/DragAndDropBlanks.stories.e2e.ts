import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectElement,
  expectNoElement,
  replaceText,
  testStory,
  switchMode,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/drag-and-drop-blanks/DragAndDropBlanks/Default"
const content = "[data-editor-story-content]"

testStory(
  story,
  "identical chips can be placed and returned independently without dragging",
  async (view) => {
    const pool = `${content} [role="group"][aria-label="Antworten"] button`
    const returnFrom = (index: number) =>
      `${content} button[aria-label="Antwort Hund aus Lücke ${index} zurücklegen"]`
    async function placeDog() {
      const index = await view.evaluate<number>(
        `Array.from(document.querySelectorAll(${JSON.stringify(pool)})).findIndex(button => !button.hidden && button.textContent === "Hund")`,
      )
      await clickInView(view, `${pool}:nth-child(${index + 1})`)
    }
    const availableDogs = () =>
      view.evaluate<number>(
        `Array.from(document.querySelectorAll(${JSON.stringify(pool)})).filter(button => !button.hidden && button.textContent === "Hund").length`,
      )

    await switchMode(view, EditorMode.Answering)
    await expectElement(view, pool)
    const initialDogs = await availableDogs()
    await placeDog()
    await placeDog()
    await expectElement(view, returnFrom(1))
    await expectElement(view, returnFrom(2))
    expect(await availableDogs()).toBe(initialDogs - 2)

    await view.evaluate(`document.querySelector(${JSON.stringify(returnFrom(1))}).focus()`)
    await view.press("Enter")
    await expectNoElement(view, returnFrom(1))
    await expectElement(view, returnFrom(2))
    expect(await availableDogs()).toBe(initialDogs - 1)
  },
)

testStory(story, "tags stay editable and disappear when left empty", async (view) => {
  const pool = '[aria-label="Lernvorschau"] [role="group"][aria-label="Antworten"]'
  const tag = '[aria-label="Falsche Antwort 1"]'

  await replaceText(view, tag, "Kater")
  await waitForText(view, pool, "Kater")

  await view.press("Home")
  await view.press("End", { modifiers: ["Shift"] })
  await view.press("Backspace")
  await expectElement(view, '[aria-label="Falsche Antwort 2"]')
  await view.press("Enter")
  await expectNoElement(view, '[aria-label="Falsche Antwort 2"]')
  expect(await view.evaluate<string>(`document.activeElement.getAttribute("aria-label")`)).toBe(
    "Falsche Antwort",
  )
})
