import { expect } from "bun:test"

import { hasElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet/"
const preview = '[aria-label="Lernvorschau"]'
const author = '[aria-label="Inhalt bearbeiten"]'
const reset = '[aria-label="Vorschau zurücksetzen"]'

testStory(
  story + "SingleChoice",
  "checking locks an answer, retry consumes no attempt and reset clears only preview",
  async (view) => {
    const exercise = `${preview} [data-id=sum]`
    const action = `${exercise} button`
    const first = `${exercise} label:first-child input`
    const second = `${exercise} label:last-child input`
    await waitForText(view, exercise, "Wie viel")
    await view.scrollTo(preview, { block: "center" })
    expect(await hasElement(view, `${action}:disabled`)).toBe(true)
    await view.click(first)
    await view.scrollTo(action, { block: "center" })
    await view.click(action)
    await waitForText(view, exercise, "Nochmal probieren")
    expect(await hasElement(view, `${first}:checked:disabled`)).toBe(true)
    await view.scrollTo(action, { block: "center" })
    await view.click(action)
    expect(await hasElement(view, `${exercise} input:checked`)).toBe(false)
    await view.scrollTo(second, { block: "center" })
    await view.click(second)
    await view.scrollTo(action, { block: "center" })
    await view.click(action)
    await waitForText(view, exercise, "Genau richtig!")
    expect(await hasElement(view, action)).toBe(false)
    await view.click(reset)
    await waitForText(view, exercise, "2 Versuche übrig")
    expect(await hasElement(view, `${exercise} input:checked`)).toBe(false)
    expect(
      await hasElement(view, `${author} [aria-label="Antwort 2 als richtig markieren"]:checked`),
    ).toBe(true)
  },
)

testStory(
  story + "Authoring",
  "live author edits and simulated submission never leave preview",
  async (view) => {
    await waitForText(view, preview, "Welche Zahlen")
    await view.evaluate(
      `document.querySelector('${author} [data-id=even] [aria-label="Antwort 2 als richtig markieren"]').click()`,
    )
    await view.evaluate(
      `document.querySelectorAll('${preview} [data-id=even] input').forEach(input=>input.click())`,
    )
    await view.evaluate(`document.querySelector('${preview} [data-id=even] button').click()`)
    await waitForText(view, preview, "Genau richtig!")
    await view.evaluate(`document.querySelector('${preview} footer button:last-child').click()`)
    await waitForText(view, preview, "Vorschau: Abgabe erhalten")
    expect(await hasElement(view, `${preview} [data-id=prime] input:enabled`)).toBe(false)
    expect(await hasElement(view, `${preview} [data-id=prime] [role=status]`)).toBe(false)
    await view.evaluate(`document.querySelector('${preview} button').click()`)
    await waitForText(view, preview, "Freigegebenes Feedback")
    expect(await hasElement(view, `${preview} button`)).toBe(false)
    await view.click(reset)
    await waitForText(view, preview, "Gemeinsam überprüfen")
    expect(
      await hasElement(
        view,
        `${author} [data-id=even] [aria-label="Antwort 2 als richtig markieren"]:checked`,
      ),
    ).toBe(true)
  },
)

testStory(
  story + "Learner",
  "collective checking leaves individual and unanswered exercises editable",
  async (view) => {
    await waitForText(view, "article", "Gemeinsam überprüfen")
    await view.click("[data-id=even] input")
    await view.scrollTo("[data-id=prime] input", { block: "center" })
    await view.click("[data-id=prime] input")
    await view.click("article footer button:first-child")
    await waitForText(view, "[data-id=prime]", "Nochmal probieren")
    expect(await hasElement(view, "[data-id=even] input:checked:enabled")).toBe(true)
    expect(await hasElement(view, "[data-id=sum] input:enabled")).toBe(true)
    expect(await hasElement(view, "article footer button:first-child:disabled")).toBe(true)
    await view.click("article footer button:last-child")
    await waitForText(view, "[data-story-content]", "Arbeitsblatt abgegeben")
    expect(await hasElement(view, "article button")).toBe(false)
  },
)

testStory(
  story + "ReadOnly",
  "presentation shows prompts without response or review controls",
  async (view) => {
    await waitForText(view, "article", "Welche Zahlen")
    expect(await hasElement(view, "article :is(button,input,textarea,select)")).toBe(false)
  },
)
