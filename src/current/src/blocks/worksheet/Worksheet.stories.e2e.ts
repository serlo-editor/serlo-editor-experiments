import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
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
    await expectElement(view, `${content} footer button:disabled`)

    if (variant === "Mixed") {
      expect(await isBelow(view, exercise, intro)).toBe(true)
      expect(await getStyle(view, exercise, "border-top-width")).toBe("1px")
    }

    await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await waitForText(view, exercise, "Aufgabenstellung")
    expect(await getStyle(view, exercise, "border-right-width")).toBe("1px")
  })
}

testStory(
  `${story}/OneExercise`,
  "keyboard practice moves focus through review and exhaustion",
  async (view) => {
    const footer = `${content} footer`
    const action = `${footer} button`
    const status = `${footer} [role=status]`
    const inputs = `${exercise} input[type=checkbox]`
    const option = `${inputs}:checked`

    await setWidth(view, content, 280)
    await waitForText(view, action, "Überprüfen")
    await expectElement(view, `${action}:disabled`)
    expect(await getStyle(view, footer, "position")).toBe("sticky")

    const incorrect = `${exercise} label:nth-of-type(2)`
    await view.evaluate(
      `document.querySelector(${JSON.stringify(incorrect)}).scrollIntoView({ block: "center" })`,
    )
    await view.click(incorrect)
    await expectNoElement(view, `${exercise} [data-result]`)
    await view.evaluate(`document.querySelector(${JSON.stringify(action)}).focus()`)
    await view.press("Enter")
    await waitForText(view, `${action}:focus`, "Weiter bearbeiten")
    await waitForText(view, status, "Deine Antworten wurden überprüft.")
    await waitForText(
      view,
      `${exercise} [role=status]`,
      "Deine Auswahl ist noch nicht ganz richtig.",
    )
    await expectNoElement(view, `${inputs}:enabled`)

    await view.press("Enter")
    await waitForText(view, `${action}:focus`, "Überprüfen")
    await expectElement(view, `${option}:enabled`)
    await expectNoElement(view, `${exercise} [data-result]`)

    await view.press("Enter")
    await waitForText(view, `${status}:focus`, "Keine weiteren Überprüfungen möglich.")
    await expectElement(view, `${option}:disabled`)
    await expectNoElement(view, action)
  },
)

testStory(
  `${story}/Authoring`,
  "authors can change the worksheet policy and retries",
  async (view) => {
    const mode = `${content} select:has(option[value=submission])`
    const count = `${content} input[type=number]`
    const value = (selector: string) =>
      view.evaluate<string>(`document.querySelector('${selector}').value`)
    const select = (selector: string, value: string) =>
      view.evaluate(`(() => {
    const field = document.querySelector(${JSON.stringify(selector)})
    field.value = ${JSON.stringify(value)}
    field.dispatchEvent(new Event('change', { bubbles: true }))
  })()`)

    expect(await value(mode)).toBe("unlimited")
    await expectNoElement(view, count)
    await setWidth(view, content, 280)

    await select(mode, "limited")
    expect(await value(count)).toBe("1")
    await view.click(count)
    await view.press("ArrowUp")
    await view.press("ArrowUp")
    expect(await value(count)).toBe("3")
    await view.press("End")
    await view.press("Backspace")
    await view.type("0")
    await expectElement(view, `${count}:invalid`)
    await view.press("Tab")
    expect(await value(count)).toBe("3")

    await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
    await expectNoElement(view, mode)
    await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    expect(await value(count)).toBe("3")
    for (const otherMode of ["submission", "unlimited"]) {
      await select(mode, otherMode)
      expect(await value(mode)).toBe(otherMode)
      await expectNoElement(view, count)
      await select(mode, "limited")
      expect(await value(count)).toBe("3")
    }
  },
)

testStory(
  `${story}/Mixed`,
  "authors can insert, duplicate, move and delete worksheet items",
  async (view) => {
    const add = `${content} button[popovertarget]:has(svg.lucide-plus)`
    const picker = `${content} [aria-label="Element auswählen"]:popover-open`
    const items = `${content} > div > div > [data-id]`
    const itemIds = () =>
      view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(items)}), item => item.dataset.id)`,
      )

    await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 320)
    await view.click(add)
    await view.click(`${picker} button:first-child`)
    const [newText] = await itemIds()
    if (!newText) throw new Error("Expected the new text block")
    expect(await itemIds()).toEqual([newText, "prime-introduction", "prime-exercise"])
    await expectElement(view, `${items}[data-id="${newText}"] [role="textbox"]:focus`)

    async function clickAction(item: string, label: string) {
      const selector = `${item} [aria-label="${label}"]`
      await view.evaluate(
        `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center" })`,
      )
      await view.click(selector)
    }

    await clickAction(exercise, "Element duplizieren")
    const copyId = (await itemIds()).at(-1)
    if (!copyId) throw new Error("Expected the duplicated exercise")
    const copy = `${content} [data-id="${copyId}"]`
    expect(copyId).not.toBe("prime-exercise")
    await waitForText(view, copy, "Welche Zahlen sind Primzahlen?")
    expect(
      await view.evaluate(
        `Array.from(document.querySelectorAll('${copy} input:not([type=checkbox])'), input => input.value)`,
      ),
    ).toEqual(["2", "4", "7"])

    await clickAction(copy, "Nach oben verschieben")
    expect(await itemIds()).toEqual([newText, "prime-introduction", copyId, "prime-exercise"])

    const confirmation = `${copy} [aria-label="Element wirklich löschen?"]:popover-open`
    await clickAction(copy, "Element löschen")
    await view.click(`${confirmation} button:first-child`)
    await expectElement(view, copy)
    await clickAction(copy, "Element löschen")
    await view.click(`${confirmation} button:last-child`)
    expect(await itemIds()).toEqual([newText, "prime-introduction", "prime-exercise"])

    const addAtEnd = `${content} > div > div > div:last-child button[popovertarget]`
    await view.evaluate(
      `document.querySelector(${JSON.stringify(addAtEnd)}).scrollIntoView({ block: "center" })`,
    )
    await view.click(addAtEnd)
    await view.click(`${picker} button:last-child`)
    const ids = await itemIds()
    expect(ids).toHaveLength(4)
    await waitForText(view, `${items}[data-id="${ids.at(-1)}"]`, "Aufgabenstellung")
  },
)
