import { expect } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  getRect,
  getStyle,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const stories = "blocks/rich-text/RichTextBlock"
const story = `${stories}/Empty`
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

  await view.click("main h2")
  expect(await visibility()).toBe("hidden")
})

testStory(story, "authors can build a box with a table and a formula", async (view) => {
  const tool = (label: string) => `${toolbar} [aria-label="${label}"]`

  await view.click(editor)
  await clickInView(view, tool("Box"))
  await view.type("Merksatz")
  await view.press("Enter")
  await view.type("Es gilt $x^2")
  // The input rule reacts to the closing character being typed on its own.
  await view.type("$")
  await waitForText(view, `${preview} .box .box__title`, "Merksatz")
  await waitForText(view, `${preview} .box .math math`, "x2")

  await clickInView(view, tool("Tabelle"))
  await expectElement(view, `${preview} .box table tr:nth-child(3)`)
  await clickInView(view, `${toolbar} button[popovertarget]`)
  await clickInView(view, `${toolbar} :popover-open button:last-child`)
  await expectNoElement(view, `${preview} table`)
})

testStory(
  `${stories}/AllBlocks`,
  "learners open spoilers and see typeset content",
  async (view) => {
    const spoiler = `${preview} details`

    await expectNoElement(view, `${spoiler}[open]`)
    await clickInView(view, `${spoiler} summary`)
    await expectElement(view, `${spoiler}[open]`)
    await expectElement(view, `${preview} .equation-chain math`)
    await expectElement(view, `${preview} .image-gallery img:nth-child(2)`)
  },
)
