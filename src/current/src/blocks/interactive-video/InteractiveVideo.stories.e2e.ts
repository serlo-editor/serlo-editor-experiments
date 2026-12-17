import {
  clickInView,
  expectElement,
  expectNoElement,
  replaceText,
  testStory,
  waitFor,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

import { loadVideo } from "./video-e2e"

const story = "blocks/interactive-video/InteractiveVideo"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const video = `${content} [data-id="video-one"]`

async function seek(view: Bun.WebView, seconds: number) {
  const player = `document.querySelector(${JSON.stringify(`${video} video`)})`
  await view.evaluate(`(() => {
    const video = ${player}
    video.pause()
    video.currentTime = ${seconds}
  })()`)
  await waitFor(view, `${player}?.seeking === false`)
}

testStory(
  `${story}/Answering`,
  "optional marker opens automatically and permits continuation without an answer",
  async (view) => {
    await loadVideo(view, `${video} video`)
    await seek(view, 1.1)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 2 + 3?")
    await expectElement(view, `${video} [role="dialog"][aria-modal="true"]`)
    await clickInView(view, `${video} [role="dialog"] header button`)
    await expectNoElement(view, `${video} [role="dialog"]`)
    await seek(view, 2)
    await waitForText(view, `${video} [role="status"]`, "0 von 3 Aufgaben abgeschlossen · 0:02")
    await expectNoElement(view, `${video} [role="dialog"]`)
  },
)

testStory(
  `${story}/Answering`,
  "required marker prevents seeking past it until a correct child check",
  async (view) => {
    await loadVideo(view, `${video} video`)
    await seek(view, 4)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 3 + 4?")
    await waitForText(view, `${video} [role="dialog"] header button`, "Nochmal ansehen")
    await clickInView(view, `${video} [role="dialog"] label:has(input[value="required-six"])`)
    await clickInView(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, `${video} [role="dialog"]`, "🐸 Das stimmt leider noch nicht ganz.")
    await waitForText(view, video, "0 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await clickInView(view, `${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await clickInView(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, `${video} [role="dialog"]`, "Genau richtig!")
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${video} [role="dialog"] header button`, "Weiter")
    await clickInView(view, `${video} [role="dialog"] header button`)
    await seek(view, 4)
    await waitForText(view, `${video} [role="status"]`, "1 von 3 Aufgaben abgeschlossen · 0:04")
    await expectNoElement(view, `${video} [role="dialog"]`)
  },
)

testStory(
  `${story}/Answering`,
  "valid free text submission completes a required manual marker",
  async (view) => {
    await loadVideo(view, `${video} video`)
    await clickInView(view, `${video} [aria-label="Deine Gedanken bei 0:05"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 3 + 4?")
    await clickInView(view, `${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await clickInView(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `${video} [role="dialog"] header button`)
    await clickInView(view, `${video} [aria-label="Deine Gedanken bei 0:05"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Was hast du gelernt?")
    await clickInView(view, `${video} textarea`)
    await view.type("Hallo Welt")
    await clickInView(view, `${video} [role="dialog"] section button`)
    await waitForText(view, video, "2 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${video} [role="dialog"] header button`, "Weiter")
  },
)

testStory(
  `${story}/Authoring`,
  "author creates, edits, and deletes markers reflected in the learner preview",
  async (view) => {
    await clickInView(view, `${author} ul[aria-label="Aufgaben im Video"] li:nth-child(2) button`)
    await replaceText(view, `${author} input[aria-label="Titel der Aufgabe"]`, "Neue Frage")
    await replaceText(view, `${author} input[aria-label="Zeitpunkt der Aufgabe in Sekunden"]`, "4")
    await expectElement(view, `${preview} [aria-label="Neue Frage bei 0:04"]`)

    await clickInView(view, `${author} button:has(svg.lucide-plus)`)
    await waitForText(view, `${preview} [role="status"]`, "0 von 4 Aufgaben abgeschlossen")
    await clickInView(view, `${author} [data-child-id] button[aria-label="Aufgabe löschen"]`)
    await waitForText(view, `${preview} [role="status"]`, "0 von 3 Aufgaben abgeschlossen")
    await expectElement(view, `${preview} [aria-label="Neue Frage bei 0:04"]`)
  },
)
