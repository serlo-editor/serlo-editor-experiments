import { expect } from "bun:test"

import {
  expectElement,
  getRect,
  getStyle,
  testStory,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/rich-text/RichTextBlock/EmptyAuthoring"
const workspace = "[data-editor-story-content]"
const editor = `${workspace} [aria-label="Inhalt bearbeiten"] [contenteditable=true]`
const preview = `${workspace} [aria-label="Lernvorschau"]`
const toolbar = "[role=toolbar]"

testStory(story, "Alt and a number switch the story mode while typing", async (view) => {
  await view.click(editor)
  for (const [key, expected] of [
    ["2", "giving-feedback"],
    ["3", "answering"],
    ["4", "viewing-feedback"],
    ["1", "editing-content"],
  ] as const) {
    // Option+number types a special character on macOS, so only `code` identifies the key.
    await view.evaluate(`document.activeElement.dispatchEvent(new KeyboardEvent("keydown", {
      key: "¡", code: "Digit${key}", altKey: true, bubbles: true, cancelable: true,
    }))`)
    await waitFor(view, `document.querySelector('[data-story-mode]').value === "${expected}"`)
  }
})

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
