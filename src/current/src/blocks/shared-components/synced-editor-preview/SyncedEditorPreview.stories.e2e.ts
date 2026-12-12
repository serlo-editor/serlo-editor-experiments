import { expect, test } from "bun:test"

import { createE2EView, navigateToStory } from "@editor/test-utils/gallery-e2e"

const worksheet = "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet"

test("mode controls show edit, preview, or both panes", async () => {
  await using view = createE2EView()
  await navigateToStory(view, worksheet)

  const visiblePanes = () =>
    view.evaluate<boolean[]>(`Array.from(document.querySelectorAll('[data-scroll-sync-frame]'),
      (frame) => frame.getClientRects().length > 0)`)

  expect(await visiblePanes()).toEqual([true, true])
  await view.click('[aria-label="Edit only"]')
  expect(await visiblePanes()).toEqual([true, false])
  await view.click('[aria-label="Preview only"]')
  expect(await visiblePanes()).toEqual([false, true])
  await view.click('[aria-label="Edit and preview"]')
  expect(await visiblePanes()).toEqual([true, true])
})

test("preview moves below authoring when its container narrows", async () => {
  await using view = createE2EView()
  await navigateToStory(view, worksheet)

  const stacked = (width: number) =>
    view.evaluate<boolean>(`(() => {
      const workspace = document.querySelector('[data-scroll-sync]')
      workspace.style.width = '${width}px'
      const [authoring, preview] = workspace.querySelectorAll('[data-scroll-sync-frame]')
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

  await view.click('[aria-label="Preview only"]')
  const afterResize = await view.evaluate<number>(`new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      resolve(document.querySelectorAll('[data-scroll-sync-pane]')[1].scrollTop)
    }))
  })`)
  expect(afterResize).toBe(previewPosition)
  await view.click('[aria-label="Edit and preview"]')

  const remaining = await view.evaluate<number>(`new Promise(resolve => {
    const [authoring, preview] = document.querySelectorAll('[data-scroll-sync-pane]')
    authoring.addEventListener('scroll', () => {
      resolve(authoring.scrollHeight - authoring.clientHeight - authoring.scrollTop)
    }, { once: true })
    preview.scrollTop = preview.scrollHeight
  })`)
  expect(remaining).toBeLessThanOrEqual(1)
})
