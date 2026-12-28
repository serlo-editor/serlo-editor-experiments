import { EditorMode } from "@editor/editor"
import {
  clickInView,
  expectNoElement,
  testStory,
  waitFor,
  waitForText,
  switchMode,
} from "@editor/test-utils/gallery-e2e"

import { loadVideo } from "./video-e2e"

const story = "blocks/interactive-video/InteractiveVideo/Default"
const video = "[data-editor-story-content] [data-id=video-one]"
const dialog = `${video} [role=dialog]`
const action = `${dialog} header button`
const check = `${video} [data-child-id=video-one-required] > div > button`

testStory(
  story,
  "required markers block seeking until their exercise is completed",
  async (view) => {
    await switchMode(view, EditorMode.Answering)
    await loadVideo(view, `${video} video`)
    await seek(view, 4)
    await waitForText(view, dialog, "Wie viel ist 3 + 4?")
    await waitForText(view, `${video} [role=status]`, "0 von 3 Aufgaben abgeschlossen · 0:03")
    await clickInView(view, `${dialog} label:has(input[value=required-six])`)
    await clickInView(view, check)
    await waitForText(view, action, "Nochmal ansehen")
    await waitForText(view, check, "Nochmal probieren")

    await clickInView(view, check)
    await clickInView(view, `${dialog} label:has(input[value=required-seven])`)
    await clickInView(view, check)
    await waitForText(view, action, "Weiter")
    await waitForText(view, `${video} [role=status]`, "1 von 3 Aufgaben abgeschlossen")
    await clickInView(view, action)
    await waitFor(view, `document.querySelector(${JSON.stringify(dialog)}) === null`)
    await seek(view, 4.25)
    await waitForText(view, `${video} [role=status]`, "1 von 3 Aufgaben abgeschlossen · 0:04")
    await expectNoElement(view, dialog)
  },
)

async function seek(view: Bun.WebView, seconds: number) {
  const player = `document.querySelector(${JSON.stringify(`${video} video`)})`
  await view.evaluate(`(() => {
    const video = ${player}
    video.pause()
    video.currentTime = ${seconds}
  })()`)
  await waitFor(view, `${player}?.seeking === false`)
}
