import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("explicit view mode stays read-only while another field is editable in authoring mode", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "blocks/shared-components/rich-text-field/RichTextField/MixedModes")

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
