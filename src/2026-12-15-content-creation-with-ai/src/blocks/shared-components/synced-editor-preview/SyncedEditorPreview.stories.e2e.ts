import { expect } from "bun:test"

import { expectElement, isBelow, setWidth, testStory } from "@editor/test-utils/gallery-e2e"

const worksheet = "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet"

testStory(worksheet, "reset clears the learner's reading progress", async (view) => {
  const checkbox = '[aria-label="Lernvorschau"] input[type=checkbox]'

  await view.scrollTo('[aria-label="Vorschau"]', { block: "start" })
  await view.click(checkbox)
  await expectElement(view, `${checkbox}:checked`)

  await view.click('[aria-label="Vorschau zurücksetzen"]')
  await expectElement(view, `${checkbox}:not(:checked)`)
})

testStory(worksheet, "preview moves below authoring in narrow containers", async (view) => {
  const workspace = "[data-scroll-sync]"
  const authoring = `${workspace} [aria-label="Inhalt bearbeiten"]`
  const preview = `${workspace} [aria-label="Vorschau"]`

  await setWidth(view, workspace, 1000)
  expect(await isBelow(view, preview, authoring)).toBe(false)

  await setWidth(view, workspace, 400)
  expect(await isBelow(view, preview, authoring)).toBe(true)
})

testStory(worksheet, "scrolling either pane moves its partner", async (view) => {
  const [previewTop, authoringRemaining] = await view.evaluate<[number, number]>(`(async () => {
    const authoring = document.querySelector('[aria-label="Inhalt bearbeiten"]')
    const preview = document.querySelector('[aria-label="Lernvorschau"]')
    const scroll = (source, top, target) => new Promise(resolve => {
      target.addEventListener('scroll', resolve, { once: true })
      source.scrollTop = top
    })

    await scroll(authoring, 100, preview)
    const previewTop = preview.scrollTop
    await scroll(preview, preview.scrollHeight, authoring)
    return [previewTop, authoring.scrollHeight - authoring.clientHeight - authoring.scrollTop]
  })()`)

  expect(previewTop).toBeGreaterThan(0)
  expect(authoringRemaining).toBeLessThanOrEqual(1)
})
