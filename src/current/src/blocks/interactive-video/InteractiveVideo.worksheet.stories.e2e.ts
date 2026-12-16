import { expect } from "bun:test"

import {
  clickInView as click,
  expectElement,
  expectNoElement,
  testStory,
  waitForText,
} from "@editor/test-utils/gallery-e2e"

import { insertElement } from "../worksheet/worksheet-e2e"
import { loadVideo } from "./video-e2e"

const story = "blocks/worksheet/Worksheet"
const content = "[data-editor-story-content]"
const author = `${content} [aria-label="Inhalt bearbeiten"]`
const preview = `${content} [aria-label="Lernvorschau"]`

testStory(
  `${story}/MixedVideo`,
  "checking a nested marker never checks its worksheet siblings",
  async (view) => {
    const video = `${content} [data-id="video-one"]`
    const prime = `${content} [data-id="prime-exercise"]`
    await loadVideo(view, `${video} video`)
    await click(view, `${video} [aria-label="Pflichtfrage bei 0:03"]`)
    await click(view, `${video} [role="dialog"] label:has(input[value="required-seven"])`)
    await click(view, `${video} [data-child-id="video-one-required"] > div > button`)
    await waitForText(view, video, "1 von 3 Aufgaben abgeschlossen")
    await expectNoElement(view, `${prime} [role=status]:not(:empty)`)
    await expectElement(view, `${content} footer button:disabled`)
    await click(view, `${prime} label:first-of-type`)
    await expectElement(view, `${content} footer button:not(:disabled)`)
  },
)

testStory(
  `${story}/MultipleVideos`,
  "two videos keep required progress and answers separate",
  async (view) => {
    const first = `${content} [data-id="video-one"]`
    const second = `${content} [data-id="video-two"]`
    await loadVideo(view, `${first} video`)
    await loadVideo(view, `${second} video`)
    await waitForText(view, first, "0 von 3 Aufgaben abgeschlossen")
    await waitForText(view, second, "0 von 1 Aufgaben abgeschlossen")
    await click(view, `${second} [aria-label="Zweites Video bei 0:02"]`)
    await click(view, `${second} [role="dialog"] label:has(input[value="second-three"])`)
    await click(view, `${second} [data-child-id="video-two-required"] > div > button`)
    await waitForText(view, second, "1 von 1 Aufgaben abgeschlossen")
    await waitForText(view, first, "0 von 3 Aufgaben abgeschlossen")
    await click(view, `${second} [role="dialog"] header button`)
    await click(view, `${first} [aria-label="Pflichtfrage bei 0:03"]`)
    await expectElement(
      view,
      `${first} [role="dialog"] input[value="required-seven"]:not(:checked)`,
    )
  },
)

testStory(
  `${story}/VideoAuthoring`,
  "duplicating regenerates nested IDs and preview answers are isolated",
  async (view) => {
    await waitForText(view, author, "Interaktives Video")
    await click(view, `${author} [data-id="video-one"] [aria-label="Element duplizieren"]`)
    const copy = `${author} [data-id]:has(input[type=url]):not([data-id="video-one"])`
    const copyId = await view.evaluate<string>(
      `document.querySelector(${JSON.stringify(copy)}).getAttribute('data-id')`,
    )
    await click(
      view,
      `${author} [data-id="video-one"] ul[aria-label="Aufgaben im Video"] li:first-child button`,
    )
    await click(view, `${copy} ul[aria-label="Aufgaben im Video"] li:first-child button`)
    const childIds = await view.evaluate<string[]>(
      `Array.from(document.querySelectorAll(${JSON.stringify(`${author} [data-child-id]`)}), node => node.getAttribute('data-child-id'))`,
    )
    expect(childIds).toHaveLength(2)
    expect(new Set(childIds).size).toBe(2)
    const original = `${preview} [data-id="video-one"]`
    await loadVideo(view, `${original} video`)
    await click(view, `${original} [aria-label="Optionaler Halt bei 0:01"]`)
    await click(view, `${original} [role="dialog"] label:has(input[value="optional-five"])`)
    await click(view, `${original} [data-child-id="video-one-optional"] > div > button`)
    await waitForText(view, original, "1 von 3 Aufgaben abgeschlossen")
    await waitForText(view, `${preview} [data-id="${copyId}"]`, "0 von 3 Aufgaben abgeschlossen")
    await insertElement(
      view,
      `${author} button[popovertarget]:has(svg.lucide-plus)`,
      "Interaktives Video",
    )
    await expectElement(
      view,
      `${author} [data-id]:has(input[type=url]):not([data-id="video-one"], [data-id="${copyId}"])`,
    )
  },
)
