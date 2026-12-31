import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, switchMode } from "@editor/test-utils/gallery-e2e"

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

    async function pick(text: string) {
      await expectElement(view, `${pool} button`)
      const index = await view.evaluate<number>(
        `[...document.querySelectorAll('${pool} button')].findIndex((chip) => chip.textContent === "${text}")`,
      )
      await clickInView(view, `${pool} button:nth-child(${index + 1})`)
    }

    await switchMode(view, EditorMode.Answering)
    await pick("Erde")
    await clickInView(view, planets)
    await pick("Sonne")
    await clickInView(view, star)
    await expectElement(view, earth)
    await expectElement(view, sun)

    await switchMode(view, EditorMode.GivingFeedback)
    await expectElement(view, `${planets}:disabled`)
    await expectElement(view, `${star}:disabled`)
    await expectElement(view, earth)
    await expectElement(view, sun)
  },
)
