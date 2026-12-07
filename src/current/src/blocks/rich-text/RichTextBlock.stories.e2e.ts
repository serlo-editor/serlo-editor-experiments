import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("compact toolbar appears on focus and toggles heading and marks", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/EmptyAuthoring")

  expect(
    await view.evaluate<string>(
      "getComputedStyle(document.querySelector('[role=toolbar]')).visibility",
    ),
  ).toBe("hidden")
  await view.click("[contenteditable=true]")
  expect(
    await view.evaluate<string>(
      "getComputedStyle(document.querySelector('[role=toolbar]')).visibility",
    ),
  ).toBe("visible")
  expect(await hasElement(view, "[role=toolbar] [aria-label=Textstil]")).toBe(false)
  await view.click("[role=toolbar] [aria-label=Überschrift]")
  expect(await hasElement(view, "[contenteditable=true] h1")).toBe(true)
  await view.click("[role=toolbar] [aria-label=Überschrift]")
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
  await view.click("main")
  expect(
    await view.evaluate<string>(
      "getComputedStyle(document.querySelector('[role=toolbar]')).visibility",
    ),
  ).toBe("hidden")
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
})

test("explicit view mode stays read-only while another field is editable in authoring mode", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/rich-text/RichTextBlock/MixedModes")

  expect(await waitForContent(view, '[aria-label="Reference text"]', "Read this")).toContain(
    "Read this",
  )
  expect(await hasElement(view, '[aria-label="Reference text"] [contenteditable]')).toBe(false)
  expect(await hasElement(view, '[aria-label="Reference text"] [role=toolbar]')).toBe(false)
  expect(
    await waitForContent(view, '[aria-label="Editable text"] [contenteditable]', "Edit this"),
  ).toContain("Edit this")
  expect(await hasElement(view, '[aria-label="Editable text"] [role=toolbar]')).toBe(true)
})
