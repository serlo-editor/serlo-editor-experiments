import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectNoElement,
  getStyle,
  isBelow,
  setWidth,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const intro = `${content} [data-id=prime-introduction]`
const exercise = `${content} [data-id=prime-exercise]`

testStory(
  `${story}/TextOnly`,
  "text-only worksheets read without an action footer",
  async (view) => {
    await waitForText(view, intro, "Eine Primzahl hat genau zwei positive Teiler.")
    await expectNoElement(view, `${content} input, ${content} button, ${content} footer`)
  },
)

for (const variant of ["OneExercise", "Mixed"]) {
  testStory(`${story}/${variant}`, `${variant} renders the same choice exercise`, async (view) => {
    await waitForText(view, exercise, "Welche Zahlen sind Primzahlen?")
    await setWidth(view, content, 280)
    expect(
      await view.evaluate<string[]>(
        `Array.from(document.querySelectorAll('${exercise} label:has(input[type=checkbox])'), label => label.textContent.trim())`,
      ),
    ).toEqual(["2", "4", "7"])
    await expectNoElement(view, `${content} button, ${content} footer`)

    if (variant === "Mixed") {
      expect(await isBelow(view, exercise, intro)).toBe(true)
      expect(await getStyle(view, exercise, "border-top-width")).toBe("1px")
    }

    await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await waitForText(view, exercise, "Aufgabenstellung")
    expect(await getStyle(view, exercise, "border-right-width")).toBe("1px")
  })
}
