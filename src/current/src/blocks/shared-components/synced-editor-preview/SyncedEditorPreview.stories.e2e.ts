import { expect } from "bun:test"

import { testStory } from "@editor/test-utils/gallery-e2e"

const worksheet = "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet"

testStory(worksheet, "reset clears the learner's reading progress", async (view) => {
  const checkbox = '[aria-label="Lernvorschau"] input[type=checkbox]'
  const checked = () => view.evaluate<boolean>(`document.querySelector('${checkbox}').checked`)

  await view.scrollTo('[aria-label="Vorschau"]', { block: "start" })
  await view.click(checkbox)
  expect(await checked()).toBe(true)

  await view.click('[aria-label="Vorschau zurücksetzen"]')
  expect(await checked()).toBe(false)
})

testStory(worksheet, "preview moves below authoring in narrow containers", async (view) => {
  const stacked = (width: number) =>
    view.evaluate<boolean>(`(() => {
      const workspace = document.querySelector('[data-scroll-sync]')
      workspace.style.width = '${width}px'
      const authoring = workspace.querySelector('[aria-label="Inhalt bearbeiten"]')
      const preview = workspace.querySelector('[aria-label="Vorschau"]')
      return preview.getBoundingClientRect().top >= authoring.getBoundingClientRect().bottom
    })()`)

  expect(await stacked(1000)).toBe(false)
  expect(await stacked(400)).toBe(true)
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
