import { expect } from "bun:test"

import { EditorMode } from "@editor/editor"
import {
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

const story = "blocks/interactive-video/InteractiveVideo"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`
const video = `${content} [data-id="video-one"]`

// Eight seconds of locally encoded WebM keep the seek tests independent of Wikimedia.
const seekFixture =
  "data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAK0EU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggKe7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjIuMy4xMDBXQYxMYXZmNjIuMy4xMDBEiYhAv0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIvfV2LNugP3+cgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4Q7msoA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYyLjMuMTAwc3PWY8CLY8WIvfV2LNugP39nyKFFo4dFTkNPREVSRIeUTGF2YzYyLjExLjEwMCBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA4LjAwMDAwMDAwMAAfQ7Z1QLXngQCjpIEAAIAwAgCdASogACAAAEcIhYWImYSIAgIAB5DzycD+/6tQgKOagQPoANEBAAEQEAAYAB5X9AwAD5gA/v+rUICjmoEH0ADRAQABEBAAGAAeV/QMAA+YAP7/q1CAo5qBC7gA0QEAARAQABgAHlf0DAAPmAD+/6tQgKOagQ+gANEBAAEQEAAYAB5X9AwAD5gA/v+rUICjmoETiADRAQABEBAAGAAeV/QMAA+YAP7/q1CAH0O2dbvnghdwo5qBAAAA0QEAARAQABgAHlf0DAAPmD+/6tQgKOZgQPoALEBAAEQEBRgAHlf0DAAPmD+/6tQgBxTu2uRu4+zgQC3iveBAfGCAaPwgQM="

async function seek(view: Bun.WebView, selector: string, seconds: number) {
  await view.evaluate(`(() => {
    const video = document.querySelector(${JSON.stringify(selector)})
    const source = ${JSON.stringify(seekFixture)}
    if (video.src !== source) video.src = source
  })()`)
  for (let attempt = 0; attempt < 50; attempt++) {
    if (
      await view.evaluate<boolean>(
        `document.querySelector(${JSON.stringify(selector)})?.readyState >= 1`,
      )
    )
      break
    await Bun.sleep(100)
  }
  expect(
    await view.evaluate<boolean>(
      `document.querySelector(${JSON.stringify(selector)})?.readyState >= 1`,
    ),
  ).toBe(true)
  await view.evaluate(`(() => {
    const video = document.querySelector(${JSON.stringify(selector)})
    video.currentTime = ${seconds}; video.dispatchEvent(new Event('timeupdate'))
  })()`)
}

testStory(
  `${story}/Answering`,
  "optional marker opens automatically and permits continuation without an answer",
  async (view) => {
    await waitForText(view, video, "Interaktives Video")
    await seek(view, `${video} video`, 1.1)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 2 + 3?")
    await expectElement(view, `${video} [role="dialog"][aria-modal="true"]`)
    await view.click(`${video} [role="dialog"] header button`)
    await expectNoElement(view, `${video} [role="dialog"]`)
    await seek(view, `${video} video`, 2)
    await expectNoElement(view, `${video} [role="dialog"]`)
    await waitForText(view, video, "0 von 3 Aufgaben abgeschlossen")
  },
)

testStory(
  `${story}/Answering`,
  "required marker prevents seeking past it until a correct child check",
  async (view) => {
    await waitForText(view, video, "Interaktives Video")
    await seek(view, `${video} video`, 4)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 3 + 4?")
    await expectElement(view, `${video} [role="dialog"] header button`)
    await waitForText(view, `${video} [role="dialog"] header button`, "Nochmal ansehen")
    await view.click(`${video} [role="dialog"] label:has(input[value="required-six"])`)
    await view.click(`${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, `${video} [role="dialog"]`, "🐸 Das stimmt leider noch nicht ganz.")
    await waitForText(view, video, "0 von 3 Aufgaben abgeschlossen")
    await view.click(`${video} [data-child-id="video-one-required"] > div > button`)
    await view.click(`${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await view.click(`${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, `${video} [role="dialog"]`, "Genau richtig!")
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${video} [role="dialog"] header button`, "Weiter")
    await view.click(`${video} [role="dialog"] header button`)
    await seek(view, `${video} video`, 4)
    await expectNoElement(view, `${video} [role="dialog"]`)
  },
)

testStory(
  `${story}/Answering`,
  "valid free text submission completes a required manual marker",
  async (view) => {
    await waitForText(view, video, "Interaktives Video")
    await view.click(`${video} [aria-label="Deine Gedanken bei 0:05"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Wie viel ist 3 + 4?")
    await view.click(`${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await view.click(`${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await view.click(`${video} [role="dialog"] header button`)
    await view.click(`${video} [aria-label="Deine Gedanken bei 0:05"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Was hast du gelernt?")
    await view.click(`${video} textarea`)
    await view.type("Hallo Welt")
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await view.click(`${video} [role="dialog"] section button`)
    await waitForText(view, video, "2 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${video} [role="dialog"] header button`, "Weiter")
  },
)

testStory(
  `${story}/Authoring`,
  "author edits markers and child exercise while preview stays isolated",
  async (view) => {
    await waitForText(view, author, "Interaktives Video")
    await view.click(`${author} ul[aria-label="Aufgaben im Video"] li:nth-child(2) button`)
    await expectElement(view, `${author} [data-child-id="video-one-required"] [role="textbox"]`)
    await view.click(
      `${author} [data-child-id="video-one-required"] label:last-of-type input[type="checkbox"]`,
    )
    await view.click(`${author} [data-child-id="video-one-required"] input[id]:not([type=number])`)
    await view.press("ControlOrMeta+A")
    await view.type("Neue Frage")
    await waitForText(view, author, "Neue Frage")
    await expectElement(view, `${author} [aria-label="Neue Frage bei 0:03"]`)
    await view.click(`${author} [data-child-id="video-one-required"] input[type=number]`)
    await view.press("ControlOrMeta+A")
    await view.type("4")
    await expectElement(view, `${author} [aria-label="Neue Frage bei 0:04"]`)
    await view.click(`${author} button:has(svg.lucide-plus)`)
    await expectElement(view, `${author} ul[aria-label="Aufgaben im Video"] li:nth-child(4)`)
    await view.click(`${author} [data-child-id] button[aria-label="Aufgabe löschen"]`)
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
    await waitForText(view, instance, "0 von 3 Aufgaben abgeschlossen")
    await view.click(`${instance} [aria-label="Optionaler Halt bei 0:01"]`)
    await view.click(`${instance} [role="dialog"] label:has(input[value="optional-five"])`)
    await view.click(`${instance} [data-child-id="video-one-optional"] > div > button`)
    await waitForText(view, instance, "1 von 3 Aufgaben abgeschlossen")
    await view.click(`${content} [aria-label="Vorschau zurücksetzen"]`)
    await waitForText(view, instance, "0 von 3 Aufgaben abgeschlossen")
    await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
    await waitForText(view, `${content} [data-id="video-one"]`, "0 von 3 Aufgaben abgeschlossen")
  },
)

testStory(
  `${story}/GivingFeedback`,
  "reviewer sees only the nested response and may comment",
  async (view) => {
    await waitForText(view, video, "Interaktives Video")
    await view.click(`${video} [aria-label="Deine Gedanken bei 0:05"]`)
    await waitForText(view, `${video} [role="dialog"]`, "Ein neues Thema")
    await expectElement(view, `${video} textarea[readonly]`)
    await view.click(`${video} [role="dialog"] section button`)
    await expectElement(view, `${video} [role="textbox"][aria-label="Rückmeldung"]`)
  },
)

testStory(`${story}/ViewingFeedback`, "released nested feedback stays read-only", async (view) => {
  await waitForText(view, video, "Interaktives Video")
  await view.click(`${video} [aria-label="Deine Gedanken bei 0:05"]`)
  await waitForText(view, `${video} [role="dialog"]`, "Gut beobachtet!")
  await expectElement(view, `${video} textarea[readonly]`)
  await expectNoElement(view, `${video} [role="textbox"][aria-label="Rückmeldung"]`)
  expect(
    await view.evaluate<string>(
      `document.querySelector(${JSON.stringify(`${video} [role="dialog"]`)}).textContent`,
    ),
  ).not.toContain("Überprüfen")
  await view.click(`[data-story-mode="${EditorMode.Answering}"]`)
  await waitForText(view, video, "Interaktives Video")
})
