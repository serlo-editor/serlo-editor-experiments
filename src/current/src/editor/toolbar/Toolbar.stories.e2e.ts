import { expect, test } from "bun:test"

import {
  createE2EView,
  hasElement,
  navigateToStory,
  waitForContent,
} from "@editor/test-utils/gallery-e2e"

test("nested units coexist in answering mode; overflow keeps controls interactive and cleans up", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/toolbar/Toolbar/NestedAnswering")
  expect(await waitForContent(view, "[role=toolbar]", "Mode: answering")).toContain(
    "Mode: answering",
  )
  await view.click("[data-serlo-editor] > div > button")
  expect(await hasElement(view, "[role=toolbar] [aria-label='Table size']")).toBe(true)
  expect(await hasElement(view, "[aria-label='Weitere Werkzeuge']")).toBe(true)
  await view.click("[aria-label='Weitere Werkzeuge']")
  await view.click("[aria-label='Table option']")
  expect(
    await view.evaluate<string | null>(
      "document.querySelector('[aria-label=\"Table option\"]')?.getAttribute('aria-pressed')",
    ),
  ).toBe("true")
  expect(await hasElement(view, "[role=toolbar] [aria-label='Table size']")).toBe(true)
  await view.evaluate(
    "document.querySelector('[data-serlo-editor]').parentElement.style.width = '900px'",
  )
  for (let attempt = 0; attempt < 30; attempt++) {
    if (!(await hasElement(view, "[aria-label='Weitere Werkzeuge']"))) break
    await Bun.sleep(50)
  }
  expect(await hasElement(view, "[aria-label='Weitere Werkzeuge']")).toBe(false)
  await view.click("[data-serlo-editor] > div > button")
  expect(await hasElement(view, "[role=toolbar] [aria-label='Table size']")).toBe(false)
  expect(await waitForContent(view, "[role=toolbar]", "Mode: answering")).toContain(
    "Mode: answering",
  )
})

test("shared toolbar is available in feedback mode", async () => {
  await using view = createE2EView()
  await navigateToStory(view, "editor/toolbar/Toolbar/Feedback")
  expect(await waitForContent(view, "[role=toolbar]", "Mode: giving-feedback")).toContain(
    "Mode: giving-feedback",
  )
})
