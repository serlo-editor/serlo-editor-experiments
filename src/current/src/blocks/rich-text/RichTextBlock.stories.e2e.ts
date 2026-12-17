import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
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
const workspace = "[data-editor-story-content]"
const authoring = `${workspace} [aria-label="Inhalt bearbeiten"]`
const preview = `${workspace} [aria-label="Lernvorschau"]`
const editor = `${authoring} [contenteditable=true]`
const toolbar = "[role=toolbar]"
const content = "Write formatted learning content."

testStory(emptyAuthoring, "author can focus and format empty text", async (view) => {
  const visibility = () => getStyle(view, toolbar, "visibility")

  expect(await visibility()).toBe("hidden")
  const textTop = (await getRect(view, `${editor} p`)).top

  await view.click(editor)
  expect((await getRect(view, `${editor} p`)).top).toBe(textTop)
  expect(await visibility()).toBe("visible")

  await view.click(`${toolbar} [aria-label="Überschrift 1"]`)
  await expectElement(view, `${editor} h1`)
  await view.click(`${toolbar} [aria-label="Fett"]`)
  await view.type("Formatted heading")
  await waitForText(view, `${editor} h1 strong`, "Formatted heading")

  await view.click("main")
  expect(await visibility()).toBe("hidden")
})

testStory(`${story}/Authoring`, "author edits preview content that learners read", async (view) => {
  await waitForText(view, editor, content)
  await waitForText(view, preview, content)

  await view.click(`${editor} p`)
  await view.press("End", { modifiers: ["Control"] })
  await view.type(" Test")
  await waitForText(view, preview, `${content} Test`)

  const mode = `[data-story-mode="${EditorMode.Answering}"]`
  await view.scrollTo(mode, { block: "center" })
  await view.click(mode)
  await waitForText(view, workspace, `${content} Test`)
  await expectNoElement(view, `${workspace} [contenteditable], ${workspace} ${toolbar}`)
  await expectElement(view, `${workspace} strong`)
})
