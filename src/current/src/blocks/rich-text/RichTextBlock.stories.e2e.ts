import { expect } from "bun:test"

import {
  expectElement,
  expectNoElement,
  getRect,
  getStyle,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/rich-text/RichTextBlock"
const emptyAuthoring = `${story}/EmptyAuthoring`
const editor = "[contenteditable=true]"
const toolbar = "[role=toolbar]"
const content = "Write formatted learning content."

testStory(emptyAuthoring, "toolbar follows focus without shifting text", async (view) => {
  const visibility = () => getStyle(view, toolbar, "visibility")
  const textTop = async () => (await getRect(view, `${editor} p`)).top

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
    await expectElement(view, selector)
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
  await expectElement(view, toolbar)
})

testStory(`${story}/Learner`, "learner shows read-only formatted content", async (view) => {
  await waitForText(view, "main", content)
  await expectNoElement(view, "[contenteditable]")
  await expectNoElement(view, toolbar)
  await expectElement(view, "main strong")
})
