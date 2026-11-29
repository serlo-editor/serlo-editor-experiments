import { expect, test } from "bun:test"

import { createE2EView, navigateToStory } from "@editor/test-utils/gallery-e2e"

test("mode controls show edit, preview, or both panes", async () => {
  await using view = createE2EView()
  await navigateToStory(
    view,
    "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet",
  )

  const visiblePanes = () =>
    view.evaluate<boolean[]>(`Array.from(document.querySelectorAll('[data-scroll-sync-frame]'),
      (frame) => frame.getClientRects().length > 0)`)
  const selected = (label: string) =>
    view.evaluate<boolean>(
      `document.querySelector('button[aria-label="${label}"]').getAttribute('aria-pressed') === 'true'`,
    )
  const select = (label: string) =>
    view.evaluate(`document.querySelector('button[aria-label="${label}"]').click()`)

  expect(await visiblePanes()).toEqual([true, true])
  expect(await selected("Edit and preview")).toBe(true)

  await select("Edit only")
  expect(await visiblePanes()).toEqual([true, false])
  expect(await selected("Edit only")).toBe(true)

  await select("Preview only")
  expect(await visiblePanes()).toEqual([false, true])
  expect(await selected("Preview only")).toBe(true)

  await select("Edit and preview")
  expect(await visiblePanes()).toEqual([true, true])
  expect(await selected("Edit and preview")).toBe(true)
})

test("scrolling either pane moves its partner through the worksheet", async () => {
  await using view = createE2EView()
  await navigateToStory(
    view,
    "blocks/shared-components/synced-editor-preview/SyncedEditorPreview/Worksheet",
  )

  expect(
    await view.evaluate<boolean>(`
      (() => {
        const [outline, phone] = document.querySelectorAll('[data-scroll-sync-frame]')
        const pane = phone.querySelector('[data-scroll-sync-pane]')
        return phone.getBoundingClientRect().width < outline.getBoundingClientRect().width &&
          parseFloat(getComputedStyle(phone).borderTopWidth) > 0 &&
          pane.scrollHeight > pane.clientHeight
      })()
    `),
  ).toBe(true)

  await view.evaluate(`
    document.querySelectorAll('[data-scroll-sync-pane]')[0].scrollTop = 400
  `)
  for (let attempt = 0; attempt < 50; attempt++) {
    if (
      await view.evaluate<boolean>(
        "document.querySelectorAll('[data-scroll-sync-pane]')[1].scrollTop > 0",
      )
    )
      break
    await Bun.sleep(100)
  }
  expect(
    await view.evaluate<boolean>(
      "document.querySelectorAll('[data-scroll-sync-pane]')[1].scrollTop > 0",
    ),
  ).toBe(true)

  await view.evaluate(`
    (() => {
      const right = document.querySelectorAll('[data-scroll-sync-pane]')[1]
      right.scrollTop = right.scrollHeight
    })()
  `)
  const leftAtEnd = `
    (() => {
      const left = document.querySelectorAll('[data-scroll-sync-pane]')[0]
      return left.scrollTop >= left.scrollHeight - left.clientHeight - 1
    })()
  `
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await view.evaluate<boolean>(leftAtEnd)) break
    await Bun.sleep(100)
  }
  expect(await view.evaluate<boolean>(leftAtEnd)).toBe(true)
})
