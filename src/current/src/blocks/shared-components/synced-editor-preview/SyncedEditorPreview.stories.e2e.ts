import { expect, test } from "bun:test"

import { createE2EView, navigateToStory } from "@editor/test-utils/gallery-e2e"

const worksheet = "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet"

test("reset clears the learner's reading progress", async () => {
  await using view = createE2EView()
  await navigateToStory(view, worksheet)

  await view.evaluate(`document.querySelector('[aria-label="Vorschau"]').scrollIntoView()`)
  const checkbox = '[aria-label="Lernvorschau"] input[type=checkbox]'
  const checked = () => view.evaluate<boolean>(`document.querySelector('${checkbox}').checked`)
  await view.click(checkbox)
  expect(await checked()).toBe(true)
  await view.click('[aria-label="Vorschau zurücksetzen"]')
  expect(await checked()).toBe(false)
})

test("preview moves below authoring when its container narrows", async () => {
  await using view = createE2EView()
  await navigateToStory(view, worksheet)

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

test("scrolling either pane moves its partner through the worksheet", async () => {
  await using view = createE2EView()
  await navigateToStory(view, worksheet)

  const previewPosition = await view.evaluate<number>(`new Promise(resolve => {
    const [authoring, preview] = document.querySelectorAll('[data-scroll-sync-pane]')
    preview.addEventListener('scroll', () => resolve(preview.scrollTop), { once: true })
    authoring.scrollTop = 100
  })`)
  expect(previewPosition).toBeGreaterThan(0)

  const remaining = await view.evaluate<number>(`new Promise(resolve => {
    const [authoring, preview] = document.querySelectorAll('[data-scroll-sync-pane]')
    authoring.addEventListener('scroll', () => {
      resolve(authoring.scrollHeight - authoring.clientHeight - authoring.scrollTop)
    }, { once: true })
    preview.scrollTop = preview.scrollHeight
  })`)
  expect(remaining).toBeLessThanOrEqual(1)
})
