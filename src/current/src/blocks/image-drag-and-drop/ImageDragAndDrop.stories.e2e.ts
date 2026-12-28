import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, switchMode } from "@editor/test-utils/gallery-e2e"

const story = "blocks/image-drag-and-drop/ImageDragAndDrop/Default"
const content = "[data-editor-story-content]"

testStory(
  story,
  "learners place chips into image zones without dragging and review their placements",
  async (view) => {
    const pool = `${content} [aria-label="Antworten"]`
    const planets = `${content} button[aria-label="Zone 1: Planeten"]`
    const star = `${content} button[aria-label="Zone 2: Stern"]`
    const earth = `${content} button[aria-label="Erde aus Zone 1 zurücklegen"]`
    const sun = `${content} button[aria-label="Sonne aus Zone 2 zurücklegen"]`

    await switchMode(view, EditorMode.Answering)
    await clickInView(view, `${pool} button:nth-child(1)`)
    await clickInView(view, planets)
    await clickInView(view, `${pool} button:nth-child(3)`)
    await clickInView(view, star)
    await expectElement(view, earth)
    await expectElement(view, sun)

    // Both planets share a small zone on the phone and must not spill out of it.
    await clickInView(view, `${pool} button:nth-child(2)`)
    await clickInView(view, planets)
    expect(
      await view.evaluate<boolean>(`(() => {
        const inside = (a, b) =>
          a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom
        const chips = [...document.querySelectorAll('${content} button[aria-label$="zurücklegen"]')]
        return chips.length === 3 && chips.every((chip) => {
          const zone = chip.parentElement
          const rect = zone.getBoundingClientRect()
          return inside(chip.getBoundingClientRect(), rect) &&
            inside(rect, zone.parentElement.getBoundingClientRect())
        })
      })()`),
    ).toBe(true)

    await switchMode(view, EditorMode.GivingFeedback)
    await expectElement(view, `${planets}:disabled`)
    await expectElement(view, `${star}:disabled`)
    await expectElement(view, earth)
    await expectElement(view, sun)
  },
)
