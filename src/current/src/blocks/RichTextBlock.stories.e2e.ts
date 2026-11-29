import { expect, test } from "bun:test"

import { createE2EView, waitForContent } from "@editor/test-utils/gallery-e2e"

test("authoring content is editable; learner content is read-only", async () => {
  const content = "Write formatted learning content."
  await using view = createE2EView()
  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Authoring")
  expect(await waitForContent(view, "[contenteditable=true]", content)).toContain(content)
  expect(await view.evaluate("document.querySelector('[role=toolbar]') !== null")).toBe(true)

  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await view.evaluate("document.querySelector('[contenteditable]') === null")).toBe(true)
  expect(await view.evaluate("document.querySelector('[role=toolbar]') === null")).toBe(true)
})
