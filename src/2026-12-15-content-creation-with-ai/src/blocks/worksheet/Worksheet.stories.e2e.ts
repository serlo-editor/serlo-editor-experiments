import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  getRect,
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
const authoring = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/TextOnly`,
  "text-only worksheets read without an action footer",
  async (view) => {
    await waitForText(view, intro, "Eine Primzahl hat genau zwei positive Teiler.")
    await expectNoElement(view, `${content} input, ${content} button, ${content} footer`)
  },
)

testStory(`${story}/TextOnly`, "adding an exercise reveals the saved policy", async (view) => {
  const mode = `${authoring} select`
  await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
  await expectNoElement(view, mode)
  await expectNoElement(view, `${preview} footer`)

  await view.click(`${authoring} button[popovertarget]:has(svg.lucide-plus)`)
  await view.click(`${authoring} [aria-label="Element auswählen"]:popover-open button:last-child`)
  await waitForText(view, `${authoring} section`, "Lückentext")
  await expectElement(view, `${authoring} [aria-label="Lückentext bearbeiten"]:focus`)
  await expectElement(view, `${mode} option[value=limited]:checked`)
  const retries = `${authoring} input[type=number]`
  expect(await view.evaluate(`document.querySelector(${JSON.stringify(retries)}).value`)).toBe("3")
})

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
    const card = `${authoring} [data-id=prime-exercise]`
    await waitForText(view, card, "Aufgabenstellung")
    expect(await getStyle(view, card, "border-right-width")).toBe("1px")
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
    expect(await getStyle(view, footer, "background-color")).toBe("rgb(245, 245, 245)")
    expect(await getStyle(view, action, "background-color")).toBe("rgb(212, 212, 212)")
    await expectElement(view, `${status}:empty`)
    await expectElement(view, `${action} svg[aria-hidden=true]`)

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
    expect(await getStyle(view, footer, "background-color")).toBe("rgb(241, 252, 233)")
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
  `${story}/MixedChoices`,
  "duplicated single choices keep independent options and attempts",
  async (view) => {
    const original = "[data-id=addition]"
    const copy = "[data-id]:not([data-id=addition]):has(section input[type=radio])"
    const radio = (item: string, index: number) =>
      `${item} label:nth-of-type(${index}) input[type=radio]`
    const click = async (selector: string) => {
      await view.scrollTo(selector, { block: "center" })
      await view.click(selector)
    }
    const switchMode = (mode: EditorMode) => click(`[data-story-mode="${mode}"]`)

    await click(`${content} ${radio(original, 2)}`)
    await switchMode(EditorMode.EditingContent)
    await setWidth(view, content, 1000)
    await click(`${authoring} ${original} [aria-label="Element duplizieren"]`)
    await waitForText(view, `${preview} ${copy}`, "Wie viel ist 2 + 3?")
    await expectNoElement(view, `${preview} input:checked`)
    const radioValues = (item: string) =>
      view.evaluate<string[]>(
        `Array.from(document.querySelectorAll(${JSON.stringify(`${preview} ${item} input[type=radio]`)}), radio => radio.value)`,
      )
    const originalIds = await radioValues(original)
    const copyIds = await radioValues(copy)
    expect(copyIds).toHaveLength(2)
    expect(new Set([...originalIds, ...copyIds]).size).toBe(4)
    await click(`${preview} ${radio(original, 1)}`)
    await click(`${preview} ${radio(copy, 2)}`)
    await expectElement(view, `${preview} ${radio(original, 1)}:checked`)
    await expectElement(view, `${preview} ${radio(copy, 2)}:checked`)

    await switchMode(EditorMode.Answering)
    await expectElement(view, `${content} ${radio(original, 2)}:checked`)
    await expectNoElement(view, `${content} ${copy} input:checked`)
    await click(`${content} ${radio(copy, 1)}`)
    await expectElement(view, `${content} ${radio(original, 2)}:checked`)
    await click(`${exercise} label:first-of-type`)
    await click(`${exercise} label:last-of-type`)
    await click(`${content} footer button`)
    await waitForText(view, `${exercise} [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} ${original} [role=status]`, "Genau richtig!")
    await expectElement(view, `${content} ${copy} label[data-result=Falsch] input:checked:disabled`)
  },
)

testStory(
  `${story}/MixedGaps`,
  "worksheet copies keep independent gaps and responses",
  async (view) => {
    const original = "[data-id=geography]"
    const copy = '[data-id]:not([data-id=geography]):has(input[aria-label="Lücke 1"])'
    const input = (item: string, index: number) => `${item} input[aria-label="Lücke ${index}"]`
    await waitForText(view, `${content} ${original} h2`, "Geografie")
    await click(`${content} ${input(original, 1)}`)
    await view.type("Costa Rica")
    await click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 1000)
    await click(`${authoring} ${original} [aria-label="Element duplizieren"]`)
    await waitForText(view, `${preview} ${copy} h2`, "Geografie")
    expect(await value(preview, original)).toBe("")
    expect(await value(preview, copy)).toBe("")
    expect(
      await view
        .evaluate<string[]>(
          `Array.from(document.querySelectorAll(${JSON.stringify(`${preview} [data-gap-id]`)}), node => node.dataset.gapId)`,
        )
        .then((ids) => new Set(ids).size),
    ).toBe(4)

    await click(`[data-story-mode="${EditorMode.Answering}"]`)
    expect(await value(content, original)).toBe("Costa Rica")
    expect(await value(content, copy)).toBe("")
    await click(`${content} ${input(original, 2)}`)
    await view.type("San José")
    await click(`${content} ${input(copy, 1)}`)
    await view.type("Portugal")
    await click(`${exercise} label:first-of-type`)
    await click(`${exercise} label:last-of-type`)
    await click(`${content} footer button`)
    await waitForText(view, `${exercise} [role=status]`, "Genau richtig!")
    await waitForText(view, `${content} ${original} [role=status]`, "Genau richtig!")
    await expectElement(view, `${content} ${copy} [data-result=Falsch] input[readonly]`)

    async function click(selector: string) {
      await view.scrollTo(selector, { block: "center" })
      await view.click(selector)
    }
    function value(scope: string, item: string) {
      return view.evaluate<string>(
        `document.querySelector(${JSON.stringify(`${scope} ${input(item, 1)}`)}).value`,
      )
    }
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
  `${story}/OneExercise`,
  "learner preview follows edits and resets only its own attempt",
  async (view) => {
    const card = `${authoring} [data-id=prime-exercise]`
    const choice = `${preview} [data-id=prime-exercise]`
    const action = `${preview} footer button`
    const panel = `${content} [aria-label="Vorschau"]`
    const expectFooterAtScreenEdge = async () => {
      const screen = await view.evaluate<{ left: number; right: number; bottom: number }>(`(() => {
        const screen = document.querySelector(${JSON.stringify(preview)})
        const { left, top } = screen.getBoundingClientRect()
        return { left, right: left + screen.clientWidth, bottom: top + screen.clientHeight }
      })()`)
      const footer = await getRect(view, `${preview} footer`)
      expect(footer.left).toBeCloseTo(screen.left, 0)
      expect(footer.right).toBeCloseTo(screen.right, 0)
      expect(footer.bottom).toBeCloseTo(screen.bottom, 0)
    }
    const click = async (selector: string) => {
      await view.evaluate(
        `document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center" })`,
      )
      await view.click(selector)
    }
    await view.click(`[data-story-mode="${EditorMode.EditingContent}"]`)
    await setWidth(view, content, 1000)
    await waitForText(view, action, "Überprüfen")
    expect(await isBelow(view, panel, authoring)).toBe(false)
    await expectFooterAtScreenEdge()
    await setWidth(view, content, 320)
    expect(await isBelow(view, panel, authoring)).toBe(true)
    await expectFooterAtScreenEdge()
    await setWidth(view, content, 1000)

    await click(`${card} input[aria-label="Antwort 1"]`)
    await view.press("End")
    await view.type("3")
    await waitForText(view, `${choice} label`, "23")

    await click(`${choice} label:first-of-type`)
    await click(action)
    await waitForText(view, `${choice} [role=status]`, "Deine Auswahl ist noch nicht ganz richtig.")
    await click(action)
    await waitForText(view, action, "Überprüfen")
    await click(action)
    await waitForText(view, `${preview} footer`, "Keine weiteren Überprüfungen möglich.")
    await expectNoElement(view, `${choice} input:enabled`)
    await expectNoElement(view, action)

    await click(`${panel} button[aria-label="Vorschau zurücksetzen"]`)
    await waitForText(view, `${action}:disabled`, "Überprüfen")
    await expectNoElement(view, `${choice} input:checked`)
    await expectElement(view, `${choice} input:enabled`)
    await waitForText(view, `${choice} label`, "23")

    await click(`[data-story-mode="${EditorMode.Answering}"]`)
    await waitForText(view, `${exercise} label`, "23")
    await expectNoElement(view, `${exercise} input:checked`)
    await expectElement(view, `${exercise} input:enabled`)
    await waitForText(view, `${content} footer button:disabled`, "Überprüfen")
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
    await view.scrollTo(textbox, { block: "center" })
    await view.click(textbox)
    await view.press("End")
    const before = await scrollTop()
    expect(before).toBeGreaterThan(0)

    await view.type(" Test")
    await waitForText(view, `${preview} ${item}`, "Teiler. Test")
    expect(Math.abs((await scrollTop()) - before)).toBeLessThanOrEqual(1)
  },
)

testStory(`${story}/LongAuthoring`, "adding a text block keeps it in view", async (view) => {
  const addAtEnd = `${authoring} > div > div:last-child button[popovertarget]`
  const textOption = `${authoring} [aria-label="Element auswählen"]:popover-open button:first-child`
  const newTextbox = `${authoring} [data-id]:nth-last-child(2) [role="textbox"]`

  await setWidth(view, content, 1000)
  await view.scrollTo(addAtEnd, { block: "center" })
  await view.click(addAtEnd)
  await view.click(textOption)

  await expectElement(view, `${newTextbox}:focus`)
  const [pane, textbox] = await view.evaluate<[DOMRect, DOMRect]>(`new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      resolve([${JSON.stringify(authoring)}, ${JSON.stringify(newTextbox)}].map(
        selector => document.querySelector(selector).getBoundingClientRect().toJSON(),
      ))
    }))
  })`)
  expect(textbox.top).toBeGreaterThanOrEqual(pane.top)
  expect(textbox.bottom).toBeLessThanOrEqual(pane.bottom)
})

testStory(
  `${story}/Mixed`,
  "authors can insert, duplicate, move and delete worksheet items",
  async (view) => {
    const add = `${authoring} button[popovertarget]:has(svg.lucide-plus)`
    const picker = `${authoring} [aria-label="Element auswählen"]:popover-open`
    const items = `${authoring} [data-id]`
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

    await clickAction(`${items}[data-id=prime-exercise]`, "Element duplizieren")
    const copyId = (await itemIds()).at(-1)
    if (!copyId) throw new Error("Expected the duplicated exercise")
    const copy = `${items}[data-id="${copyId}"]`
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

    const addAtEnd = `${authoring} > div > div:last-child button[popovertarget]`
    await view.evaluate(
      `document.querySelector(${JSON.stringify(addAtEnd)}).scrollIntoView({ block: "center" })`,
    )
    await view.click(addAtEnd)
    await view.click(`${picker} button:nth-child(2)`)
    const ids = await itemIds()
    expect(ids).toHaveLength(4)
    await waitForText(view, `${items}[data-id="${ids.at(-1)}"]`, "Multiple Choice")
  },
)
