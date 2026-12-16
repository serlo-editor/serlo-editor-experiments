import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const essay = '[data-id="essay-answer"]'

async function click(view: Parameters<Parameters<typeof testStory>[2]>[0], selector: string) {
  await view.scrollTo(selector, { block: "center" })
  await view.click(selector)
}

testStory(
  `${story}/MixedFreeText`,
  "manual submission does not block automatic worksheet check",
  async (view) => {
    await waitForText(view, `${content} ${essay}`, "Was bedeutet Solidarität")
    const field = `${content} ${essay} textarea`
    await click(view, field)
    await view.type("Einander helfen")
    await click(view, `${content} ${essay} button`)
    await waitForText(view, `${content} ${essay} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${field}[readonly]`)
    await click(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await click(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await click(view, `${content} footer button`)
    await waitForText(view, `${content} [data-id="prime-exercise"] [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} ${essay} [role=status]`, "Danke für deine Antwort!")
    await expectNoElement(view, `${content} ${essay} button`)
  },
)

testStory(
  `${story}/FreeTextAuthoring`,
  "worksheet picker and duplication copy content without responses",
  async (view) => {
    await waitForText(view, `${author} ${essay}`, "Mindestlänge der Antwort")
    await click(view, `${author} ${essay} [aria-label="Element duplizieren"]`)
    const copy = `${preview} [data-id]:not([data-id="essay-answer"]):has(textarea[aria-label="Deine Antwort"])`
    await waitForText(view, copy, "Was bedeutet Solidarität")
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(`${author} input[type=number]`)}), input => input.value)`,
      ),
    ).toEqual(["10", "10"])
    await click(view, `${preview} ${essay} textarea`)
    await view.type("Einander helfen")
    await click(view, `${preview} ${essay} button`)
    await waitForText(view, `${preview} ${essay} [role=status]`, "Danke für deine Antwort!")
    await expectElement(view, `${copy} textarea:not([readonly])`)
    await click(view, `${author} button[popovertarget]:has(svg.lucide-plus)`)
    await click(view, `${author} [aria-label="Element auswählen"] button:nth-child(7)`)
    expect(
      await view.evaluate<number>(
        `document.querySelectorAll(${JSON.stringify(`${author} input[type=number]`)}).length`,
      ),
    ).toBe(3)
    await click(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectNoElement(view, `${content} ${essay} textarea[readonly]`)
  },
)
