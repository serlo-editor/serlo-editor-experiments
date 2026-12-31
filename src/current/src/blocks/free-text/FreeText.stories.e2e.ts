import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectNoElement,
  getRect,
  switchMode,
  testStory,
  waitFor,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/free-text/FreeText/Default"
const screen = '[aria-label="Lernvorschau"]'
const submit = `${screen} section button`

for (const mode of [EditorMode.Answering, EditorMode.EditingContent]) {
  testStory(story, `submission bar slides in at the bottom (${mode})`, async (view) => {
    await switchMode(view, mode)
    const authoring = `document.querySelector('[aria-label="Inhalt bearbeiten"]')`
    await waitFor(view, `!!${authoring} === ${mode === EditorMode.EditingContent}`)

    await clickInView(view, `${screen} textarea`)
    await view.type("Zu kurz")
    await expectNoElement(view, submit)

    await view.evaluate(`(() => {
      window.barTops = []
      const sample = () => {
        const bar = document.querySelector(${JSON.stringify(submit)})?.parentElement
        if (bar) window.barTops.push(bar.getBoundingClientRect().top)
        requestAnimationFrame(sample)
      }
      sample()
    })()`)
    await view.type(" ist es nicht mehr")
    await waitFor(
      view,
      `document.querySelector(${JSON.stringify(submit)})?.parentElement.getAnimations().length === 0 && window.barTops.length > 1`,
    )
    const tops = await view.evaluate<number[]>("window.barTops")
    expect(
      new Set(tops).size,
      "Expected the bar to move through several positions",
    ).toBeGreaterThan(3)
    expect(tops[0]).toBeGreaterThan(tops.at(-1)!)
    const bar = await getRect(view, `${screen} section > :last-child`)
    expect(bar.bottom).toBeCloseTo((await getRect(view, screen)).bottom, 0)
    expect(
      await view.evaluate<boolean>(`(() => {
        const screen = document.querySelector(${JSON.stringify(screen)})
        const bar = document.querySelector(${JSON.stringify(submit)}).parentElement
        bar.style.transition = "none"
        bar.style.transform = "translateY(100%)"
        return screen.scrollHeight === screen.clientHeight
      })()`),
      "Expected the slide not to make the screen scrollable",
    ).toBe(true)
  })
}
