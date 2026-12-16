import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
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
    await expectElement(view, `${video} [role="dialog"] header button`)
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
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `${video} [role="dialog"] section button`)
    await waitForText(view, video, "2 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${video} [role="dialog"] header button`, "Weiter")
  },
)

testStory(
  `${story}/Authoring`,
  "author edits markers and child exercise while preview stays isolated",
  async (view) => {
    await waitForText(view, author, "Interaktives Video")
    await clickInView(view, `${author} ul[aria-label="Aufgaben im Video"] li:nth-child(2) button`)
    await expectElement(view, `${author} [data-child-id="video-one-required"] [role="textbox"]`)
    await clickInView(
      view,
      `${author} [data-child-id="video-one-required"] label:last-of-type input[type="checkbox"]`,
    )
    await replaceText(view, `${author} input[aria-label="Titel der Aufgabe"]`, "Neue Frage")
    await waitForText(view, author, "Neue Frage")
    await expectElement(view, `${author} [aria-label="Neue Frage bei 0:03"]`)
    await replaceText(view, `${author} input[aria-label="Zeitpunkt der Aufgabe in Sekunden"]`, "4")
    await expectElement(view, `${author} [aria-label="Neue Frage bei 0:04"]`)
    await clickInView(view, `${author} button:has(svg.lucide-plus)`)
    await expectElement(view, `${author} ul[aria-label="Aufgaben im Video"] li:nth-child(4)`)
    await clickInView(view, `${author} [data-child-id] button[aria-label="Aufgabe löschen"]`)
    await expectNoElement(view, `${author} ul[aria-label="Aufgaben im Video"] li:nth-child(4)`)
    await expectElement(view, `${preview} video`)
    await expectNoElement(
      view,
      `${preview} [data-child-id="video-one-required"] input[type=number]`,
    )
  },
)

testStory(
  `${story}/Authoring`,
  "preview reset discards only its marker answers and attempts",
  async (view) => {
    const instance = `${preview} [data-id="video-one"]`
    await loadVideo(view, `${instance} video`)
    await waitForText(view, instance, "0 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `${instance} [aria-label="Optionaler Halt bei 0:01"]`)
    await clickInView(view, `${instance} [role="dialog"] label:has(input[value="optional-five"])`)
    await clickInView(view, `${instance} [data-child-id="video-one-optional"] > div > button`)
    await waitForText(view, instance, "1 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `${content} [aria-label="Vorschau zurücksetzen"]`)
    await waitForText(view, instance, "0 von 3 Aufgaben abgeschlossen")
    await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
    await waitForText(view, `${content} [data-id="video-one"]`, "0 von 3 Aufgaben abgeschlossen")
  },
)

testStory(
  `${story}/GivingFeedback`,
  "reviewer sees only the nested response and may comment",
  async (view) => {
    await loadVideo(view, `${video} video`)
    await clickInView(view, `${video} [aria-label="Deine Gedanken bei 0:05, abgeschlossen"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Ein neues Thema")
    await expectElement(view, `${video} textarea[readonly]`)
    await clickInView(view, `${video} [role="dialog"] section button`)
    await expectElement(view, `${video} [role="textbox"][aria-label="Rückmeldung"]`)
  },
)

testStory(`${story}/ViewingFeedback`, "released nested feedback stays read-only", async (view) => {
  await loadVideo(view, `${video} video`)
  await clickInView(view, `${video} [aria-label="Deine Gedanken bei 0:05, abgeschlossen"]`)
  await waitForText(view, `${video} [role="dialog"]`, "Gut beobachtet!")
  await expectElement(view, `${video} textarea[readonly]`)
  await expectNoElement(view, `${video} [role="textbox"][aria-label="Rückmeldung"]`)
  expect(
    await view.evaluate<string>(
      `document.querySelector(${JSON.stringify(`${video} [role="dialog"]`)}).textContent`,
    ),
  ).not.toContain("Überprüfen")
  await clickInView(view, `[data-story-mode="${EditorMode.Answering}"]`)
  await waitForText(view, video, "Interaktives Video")
})
