import { expect } from "bun:test"

import {
  expectElement,
  getRect,
  getStyle,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/rich-text/RichTextBlock/EmptyAuthoring"
const workspace = "[data-editor-story-content]"
const editor = `${workspace} [aria-label="Inhalt bearbeiten"] [contenteditable=true]`
const preview = `${workspace} [aria-label="Lernvorschau"]`
const toolbar = "[role=toolbar]"

testStory(story, "authors can focus and format empty text", async (view) => {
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
  await waitForText(view, `${preview} h1 strong`, "Formatted heading")

  await view.click("main")
  expect(await visibility()).toBe("hidden")
})
