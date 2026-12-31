import { expect } from "bun:test"

import {
  clickInView,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/text-input/TextInput/Authoring"
const authoring = '[data-editor-story-content] [aria-label="Inhalt bearbeiten"]'
const undo = '[data-scroll-sync] [role="status"] button'

testStory(story, "authors can undo deleting an accepted answer", async (view) => {
  const answer = `${authoring} [aria-label="Richtige Antwort 2"]`
  await clickInView(view, `${authoring} [aria-label="Richtige Antwort 2 löschen"]`)
  await waitForText(view, undo, "Rückgängig machen")
  await clickInView(view, undo)
  expect(
    await view.evaluate<string>(`document.querySelector(${JSON.stringify(answer)}).value`),
  ).toBe("San Jose")
  await expectNoElement(view, undo)
})
