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

const story = "blocks/rich-text/RichTextBlock"
const emptyAuthoring = `${story}/EmptyAuthoring`
const workspace = "[data-editor-story-content]"
const authoring = `${workspace} [aria-label="Inhalt bearbeiten"]`
const preview = `${workspace} [aria-label="Lernvorschau"]`
const editor = `${authoring} [contenteditable=true]`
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

testStory(`${story}/Authoring`, "editing and resetting a text-only preview", async (view) => {
  const panel = `${workspace} [aria-label="Vorschau"]`
  const element = '[data-id="test"]'
  await setWidth(view, workspace, 1000)
  await waitForText(view, editor, content)
  await expectElement(view, `${authoring} ${toolbar}`)
  await expectElement(view, `${authoring} ${element} [contenteditable=true]`)
  await waitForText(view, `${preview} ${element}`, content)
  await expectNoElement(view, `${authoring} select, ${preview} footer`)
  expect(await isBelow(view, panel, authoring)).toBe(false)
  await setWidth(view, workspace, 320)
  expect(await isBelow(view, panel, authoring)).toBe(true)

  await view.click(`${editor} p`)
  await view.press("End", { modifiers: ["Control"] })
  await view.type(" Test")
  await waitForText(view, `${preview} ${element}`, `${content} Test`)
  const reset = `${panel} [aria-label="Vorschau zurücksetzen"]`
  await view.scrollTo(reset, { block: "center" })
  await view.click(reset)
  await waitForText(view, `${preview} ${element}`, `${content} Test`)
  await waitForText(view, editor, `${content} Test`)

  const mode = `[data-story-mode="${EditorMode.Answering}"]`
  await view.scrollTo(mode, { block: "center" })
  await view.click(mode)
  await waitForText(view, `${workspace} ${element}`, `${content} Test`)
  await expectNoElement(view, `${workspace} [contenteditable], ${workspace} footer`)
})

testStory(`${story}/Learner`, "learner shows read-only formatted content", async (view) => {
  await waitForText(view, "main", content)
  await expectNoElement(view, "[contenteditable]")
  await expectNoElement(view, toolbar)
  await expectElement(view, "main strong")
})
