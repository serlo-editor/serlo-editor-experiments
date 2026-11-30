import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("authoring content is editable; learner content is read-only", async () => {
  await using view = createE2EView()

  const content = "Write formatted learning content."

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Authoring")
  expect(await waitForContent(view, "[contenteditable=true]", content)).toContain(content)
  expect(await hasElement(view, "[role=toolbar]")).toBe(true)
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(false)
  await view.click("[contenteditable=true]")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(true)

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, "[role=toolbar]")).toBe(true)
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(false)
})

test("unmounting previous focused rich text does not clear current owner", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/FocusOrdering")
  await view.click("[data-serlo-editor] > div > div:nth-of-type(1) [contenteditable=true]")
  await view.click("[data-serlo-editor] > div > div:nth-of-type(2) [contenteditable=true]")
  await view.click("[data-serlo-editor] > div > button")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(true)
})

test("mode switch clears old contribution", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/SwitchingModes")
  await view.click("[contenteditable=true]")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(true)
  await view.click("[data-story-content] > button")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(false)
})

test("format controls track selection and survive toolbar interaction", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/EmptyAuthoring")
  await view.click("[contenteditable=true]")
  await view.click("[role=toolbar] [aria-label=Fett]")
  expect(
    await view.evaluate<string | null>(
      "document.querySelector('[aria-label=Fett]')?.getAttribute('aria-pressed')",
    ),
  ).toBe("true")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(true)
  await view.click("[role=toolbar] [aria-label=Textstil]")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(true)
  await view.click("main")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Fett]")).toBe(false)
})
