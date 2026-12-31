import { expect } from "bun:test"

import {
  clickInView,
  expectElement,
  expectNoElement,
  getRect,
  getStyle,
  replaceText,
  testStory,
  waitFor,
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

testStory(story, "authors can insert, edit and remove a link", async (view) => {
  const overlay = `${workspace} [role=group][aria-label="Link"]`
  const input = `${overlay} input`
  const link = `${preview} a[target=_blank][rel~=nofollow]`

  await view.click(editor)
  await clickInView(view, `${toolbar} [aria-label="Link"]`)
  await expectElement(view, `${input}:focus`)
  await view.type("javascript:alert(1)")
  await view.press("Enter")
  await waitForText(view, `${overlay} [role=alert]`, "kein gültiger Link")
  await replaceText(view, input, "serlo.org")
  await view.press("Enter")
  await waitForText(view, `${link}[href="https://serlo.org"]`, "Link")
  await waitForText(view, `${overlay} a[target=_blank]`, "https://serlo.org")

  await clickInView(view, `${overlay} [aria-label="Link bearbeiten"]`)
  await replaceText(view, input, "https://example.org")
  await view.press("Enter")
  await waitForText(view, `${link}[href="https://example.org"]`, "Link")

  await clickInView(view, `${toolbar} [aria-label="Link"]`)
  await view.press("Escape")
  await expectNoElement(view, input)
  await expectElement(view, `${editor}:focus`)

  await clickInView(view, `${overlay} [aria-label="Link entfernen"]`)
  await waitForText(view, `${preview} p`, "Link")
  await expectNoElement(view, `${preview} a`)
  await expectNoElement(view, overlay)
})

testStory(
  story,
  "authors can format inline code and choose a code block's language",
  async (view) => {
    const tool = (label: string) => `${toolbar} [aria-label="${label}"]`
    const language = `${editor} [aria-label="Programmiersprache"]`

    await view.click(editor)
    await clickInView(view, tool("Inline-Code"))
    await view.type("let")
    await waitForText(view, `${preview} p code`, "let")
    await expectNoElement(view, language)

    await clickInView(view, tool("Inline-Code"))
    await view.press("Enter")
    await clickInView(view, tool("Code-Block"))
    await view.type("return 1")
    await waitForText(view, `${preview} pre`, "return 1")
    await expectNoElement(view, `${preview} pre span`)

    // Native select popups are not part of the page, so set the value directly.
    await view.evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(language)})
    select.value = "python"
    select.dispatchEvent(new Event("change", { bubbles: true }))
  })()`)
    await waitForText(view, `${editor} pre .hljs-keyword`, "return")
    await waitForText(view, `${preview} pre .hljs-keyword`, "return")
  },
)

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
