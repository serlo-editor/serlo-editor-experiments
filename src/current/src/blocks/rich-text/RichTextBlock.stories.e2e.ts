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

  await navigateToStory(view, "blocks/rich-text/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, "[role=toolbar]")).toBe(false)
})
