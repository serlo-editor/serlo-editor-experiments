import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("authoring content is editable; learner content is read-only", async () => {
  const content = "Write formatted learning content."
  await using view = createE2EView()
  await navigateToStory(view, "blocks/RichTextBlock/Authoring")
  expect(await waitForContent(view, "[contenteditable=true]", content)).toContain(content)
  expect(await hasElement(view, "[role=toolbar]")).toBe(true)

  await navigateToStory(view, "blocks/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await hasElement(view, "[contenteditable]")).toBe(false)
  expect(await hasElement(view, "[role=toolbar]")).toBe(false)
})
