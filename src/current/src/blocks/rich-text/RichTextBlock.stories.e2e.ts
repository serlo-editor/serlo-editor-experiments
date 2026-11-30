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
  const height = await view.evaluate<number>(
    `document.querySelector('[role=toolbar]').getBoundingClientRect().height`,
  )

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, "[role=toolbar]")).toBe(true)
  expect(await hasElement(view, "[role=toolbar] button, [role=toolbar] select")).toBe(false)
  expect(
    await view.evaluate<number>(
      `document.querySelector('[role=toolbar]').getBoundingClientRect().height`,
    ),
  ).toBe(height)
})
