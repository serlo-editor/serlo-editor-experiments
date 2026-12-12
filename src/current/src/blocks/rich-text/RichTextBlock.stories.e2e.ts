import { expect } from "bun:test"

import { hasElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/rich-text/RichTextBlock"
const emptyAuthoring = `${story}/EmptyAuthoring`
const editor = "[contenteditable=true]"
const toolbar = "[role=toolbar]"
const content = "Write formatted learning content."

testStory(emptyAuthoring, "toolbar follows focus without shifting text", async (view) => {
  const visibility = () =>
    view.evaluate<string>(`getComputedStyle(document.querySelector('${toolbar}')).visibility`)
  const textTop = () =>
    view.evaluate<number>(`document.querySelector('${editor} p').getBoundingClientRect().top`)

  expect(await visibility()).toBe("hidden")
  const before = await textTop()

  await view.click(editor)
  expect(await textTop()).toBe(before)
  expect(await visibility()).toBe("visible")

  await view.click("main")
  expect(await visibility()).toBe("hidden")
})

testStory(emptyAuthoring, "toolbar toggles headings, bold and lists", async (view) => {
  async function clickAndExpect(label: string, selector: string) {
    await view.click(`${toolbar} [aria-label="${label}"]`)
    expect(await hasElement(view, selector), selector).toBe(true)
  }

  await view.click(editor)
  await clickAndExpect("Überschrift 1", `${editor} h1`)
  await clickAndExpect("Überschrift 2", `${editor} h2`)
  await clickAndExpect("Überschrift 2", `${editor} p`)
  await clickAndExpect("Fett", `${toolbar} [aria-label=Fett][aria-pressed=true]`)
  await clickAndExpect("Aufzählung", `${editor} [data-list-kind=bullet]`)
  await clickAndExpect("Nummerierte Liste", `${editor} [data-list-kind=ordered]`)
})

testStory(`${story}/Authoring`, "authoring shows editable content and a toolbar", async (view) => {
  await waitForText(view, editor, content)
  expect(await hasElement(view, toolbar)).toBe(true)
})

testStory(`${story}/Learner`, "learner shows read-only formatted content", async (view) => {
  await waitForText(view, "main", content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, toolbar)).toBe(false)
  expect(await hasElement(view, "main strong")).toBe(true)
})
