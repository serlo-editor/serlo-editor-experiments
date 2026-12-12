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

  expect(await toolbarVisibility()).toBe("hidden")
  const before = await view.evaluate<number>(
    "document.querySelector('[contenteditable=true]').getBoundingClientRect().top",
  )

  await view.click("[contenteditable=true]")
  expect(
    await view.evaluate<number>(
      "document.querySelector('[contenteditable=true]').getBoundingClientRect().top",
    ),
  ).toBe(before)
  expect(
    await view.evaluate<boolean>("document.activeElement?.matches('[contenteditable=true]')"),
  ).toBe(true)
  expect(await toolbarVisibility()).toBe("visible")

  await view.click("main")
  expect(await toolbarVisibility()).toBe("hidden")
})

test("toolbar toggles heading and marks", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/EmptyAuthoring")

  await view.click("[contenteditable=true]")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Textstil]")).toBe(false)
  await view.click("[role=toolbar] [aria-label='Überschrift 1']")
  expect(await hasElement(view, "[contenteditable=true] h1")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Überschrift 2']")
  expect(await hasElement(view, "[contenteditable=true] h2")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Überschrift 2']")
  expect(await hasElement(view, "[contenteditable=true] p")).toBe(true)
  await view.click("[role=toolbar] [aria-label=Fett]")
  expect(
    await view.evaluate<string | null>(
      "document.querySelector('[aria-label=Fett]')?.getAttribute('aria-pressed')",
    ),
  ).toBe("true")
  await view.click("[role=toolbar] [aria-label=Aufzählung]")
  expect(await hasElement(view, "[contenteditable=true] [data-list-kind=bullet]")).toBe(true)
  await view.click("[role=toolbar] [aria-label='Nummerierte Liste']")
  expect(await hasElement(view, "[contenteditable=true] [data-list-kind=ordered]")).toBe(true)
  expect(await hasElement(view, "[role=toolbar] [aria-label=Lücke]")).toBe(false)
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
  expect(
    await view.evaluate<string>("getComputedStyle(document.querySelector('main h1')).fontSize"),
  ).toBe("32px")
})
