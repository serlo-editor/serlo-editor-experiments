import { EditorMode } from "@editor/editor"
import { clickInView, expectElement, testStory, waitForText } from "@editor/test-utils/gallery-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const drag = `${content} [data-id="drag-gaps"]`

testStory(
  `${story}/MixedDragGaps`,
  "mixed exercises keep independent responses and review",
  async (view) => {
    await clickInView(view, `${content} [data-id="prime-exercise"] label:first-of-type`)
    await clickInView(view, `${content} [data-id="prime-exercise"] label:last-of-type`)
    await clickInView(view, `${drag} [role="group"][aria-label="Antworten"] button:not([hidden])`)
    await clickInView(view, `${content} footer button`)

    await waitForText(
      view,
      `${content} [data-id="prime-exercise"] [role="status"]`,
      "Genau richtig!",
    )
    await waitForText(view, `${drag} [role="status"]`, "noch nicht ganz richtig")
    await expectElement(view, `${content} [data-id="prime-exercise"] input:disabled`)
    await expectElement(view, `${drag} select[aria-label="Lücke 1"]:disabled`)
  },
)

testStory(
  `${story}/DragGapsAuthoring`,
  "duplicated drag gaps keep their own answers and do not copy preview responses",
  async (view) => {
    const original = '[data-id="drag-gaps"]'
    const copy = '[data-id]:not([data-id="drag-gaps"]):has(select[aria-label="Lücke 1"])'
    const preview = `${content} [aria-label="Lernvorschau"]`
    const gap = (scope: string, item: string) => `${scope} ${item} select[aria-label="Lücke 1"]`
    const pool = (scope: string, item: string) =>
      `${scope} ${item} [role="group"][aria-label="Antworten"] button:not([hidden])`

    await clickInView(view, pool(preview, original))
    await expectElement(view, `${gap(preview, original)} option:checked:not([value=""])`)
    await clickInView(
      view,
      `${author} ${original} [aria-label="Element bearbeiten"] button[aria-label="Element duplizieren"]`,
    )
    await expectElement(view, `${gap(preview, copy)} option[value=""]:checked`)

    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await expectElement(view, `${gap(content, original)} option[value=""]:checked`)
    await expectElement(view, `${gap(content, copy)} option[value=""]:checked`)

    await clickInView(view, pool(content, original))
    await expectElement(view, `${gap(content, original)} option:checked:not([value=""])`)
    await expectElement(view, `${gap(content, copy)} option[value=""]:checked`)
    await clickInView(view, pool(content, copy))
    await expectElement(view, `${gap(content, original)} option:checked:not([value=""])`)
    await expectElement(view, `${gap(content, copy)} option:checked:not([value=""])`)
  },
)
