import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory } from "@editor/test-utils/gallery-e2e"

const story = "blocks/image-drag-and-drop/ImageDragAndDrop/Authoring"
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

    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await clickInView(view, `${pool} button:nth-child(1)`)
    await clickInView(view, planets)
    await clickInView(view, `${pool} button:nth-child(3)`)
    await clickInView(view, star)
    await expectElement(view, earth)
    await expectElement(view, sun)

    await clickInView(view, `[data-story-mode="${EditorMode.GivingFeedback}"]`)
    await expectElement(view, `${planets}:disabled`)
    await expectElement(view, `${star}:disabled`)
    await expectElement(view, earth)
    await expectElement(view, sun)
  },
)
