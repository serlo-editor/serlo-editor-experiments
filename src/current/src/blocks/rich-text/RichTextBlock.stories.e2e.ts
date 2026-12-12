import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("toolbar appears after rich-text body receives focus and hides when focus leaves", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/EmptyAuthoring")

  const toolbarVisibility = () =>
    view.evaluate<string>("getComputedStyle(document.querySelector('[role=toolbar]')).visibility")

  const textTop = () =>
    view.evaluate<number>(
      "document.querySelector('[contenteditable=true] p').getBoundingClientRect().top",
    )

  expect(await toolbarVisibility()).toBe("hidden")
  const before = await textTop()
  await view.click("[contenteditable=true]")
  expect(await textTop()).toBe(before)
  expect(await toolbarVisibility()).toBe("visible")

  await view.click("main")
  expect(await toolbarVisibility()).toBe("hidden")
})

test("toolbar toggles heading and marks", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/EmptyAuthoring")

  await view.click("[contenteditable=true]")
  await view.click("[role=toolbar] [aria-label='Überschrift 1']")
  expect(await hasElement(view, "[contenteditable=true] h1")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Überschrift 2']")
  expect(await hasElement(view, "[contenteditable=true] h2")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Überschrift 2']")
  expect(await hasElement(view, "[contenteditable=true] p")).toBe(true)
  await view.click("[role=toolbar] [aria-label=Fett]")
  expect(await hasElement(view, '[aria-label=Fett][aria-pressed="true"]')).toBe(true)
  await view.click("[role=toolbar] [aria-label=Aufzählung]")
  expect(await hasElement(view, "[contenteditable=true] [data-list-kind=bullet]")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Nummerierte Liste']")
  expect(await hasElement(view, "[contenteditable=true] [data-list-kind=ordered]")).toBe(true)
})

test("authoring content is editable; learner content is read-only", async () => {
  await using view = createE2EView()

  const content = "Write formatted learning content."

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Authoring")
  expect(await waitForContent(view, "[contenteditable=true]", content)).toContain(content)
  expect(await hasElement(view, "[role=toolbar]")).toBe(true)

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, "[role=toolbar]")).toBe(false)
  expect(await hasElement(view, "main strong")).toBe(true)
})
