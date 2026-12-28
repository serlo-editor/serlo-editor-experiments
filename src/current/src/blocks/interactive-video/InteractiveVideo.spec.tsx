import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import type { SnapshotOf } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"
import { flushSync } from "react-dom"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleElement } from "../single-element/SingleElement.tsx"
import { Worksheet } from "../worksheet/Worksheet.tsx"
import { firstVideo } from "./story-fixture.ts"

useTestDom()

const policy = { type: "practice", retries: 1 } satisfies SnapshotOf<typeof Worksheet>["policy"]
const schemas = { answersSchema: arrangementAnswers, feedbacksSchema: arrangementFeedbacks }

test("checking a marker leaves an answered worksheet sibling unchecked", () => {
  const sibling = MultipleChoice.createSnapshot({
    task: MultipleChoice.fields.task.defaultValue(),
    options: [{ id: "yes", text: inlineText("Ja"), correct: true }],
  })
  const editor = new Editor({
    ...schemas,
    schema: Worksheet,
    mode: EditorMode.Answering,
    initialSnapshot: {
      content: Worksheet.createSnapshot({ policy, items: [firstVideo, sibling] }),
      answers: { [sibling.id]: { type: "multiple-choice", selected: ["yes"] } },
      feedbacks: {},
      attempts: {},
    },
  })
  using page = mountEditorView(editor)

  page.click('[aria-label="Pflichtfrage bei 0:03"]')
  page.click('input[value="required-seven"]')
  page.click('[data-child-id="video-one-required"] > div > button')

  expect(editor.snapshot().attempts).toEqual({ "video-one-required": 1 })
  expect(page.control<HTMLInputElement>(`[data-id="${sibling.id}"] input`).disabled).toBe(false)
})

test("optional markers open at their timestamp and allow continuation unanswered", () => {
  using page = mountEditorView(videoEditor(EditorMode.Answering))
  const video = page.control<HTMLVideoElement>("video")
  const timeUpdate = (time: number) =>
    flushSync(() => {
      video.currentTime = time
      video.dispatchEvent(new window.Event("timeupdate"))
    })

  timeUpdate(1.1)
  expect(page.control('[role="dialog"]').textContent).toContain("Wie viel ist 2 + 3?")
  page.click('[role="dialog"] header button')
  timeUpdate(2)

  expect(page.host.querySelector('[role="dialog"]')).toBeNull()
  expect(page.host.textContent).toContain("0 von 3 Aufgaben abgeschlossen · 0:02")
})

test("submitting free text completes a required manual marker", () => {
  using page = mountEditorView(
    new Editor({
      ...schemas,
      schema: SingleElement,
      mode: EditorMode.Answering,
      initialSnapshot: {
        content: SingleElement.createSnapshot({ policy, element: firstVideo }),
        answers: {
          "video-one-required": { type: "single-choice", selected: "required-seven" },
          "video-one-free": { type: "free-text", value: "Hallo Welt", submitted: false },
        },
        feedbacks: {},
        attempts: { "video-one-required": 1 },
      },
    }),
  )
  page.click('[aria-label="Deine Gedanken bei 0:05"]')
  expect(page.control('[role="dialog"] header button').textContent).toContain("Nochmal ansehen")

  page.click('[role="dialog"] section button')

  expect(page.control('[role="dialog"] header button').textContent).toContain("Weiter")
  expect(page.host.textContent).toContain("2 von 3 Aufgaben abgeschlossen")
})

test("adding, moving and removing a marker updates the learner timeline", () => {
  using page = mountEditorView(videoEditor(EditorMode.EditingContent))
  const preview = page.control('[aria-label="Lernvorschau"]')

  page.clickButton("Bei 0:00 einfügen")
  expect(preview.textContent).toContain("0 von 4 Aufgaben abgeschlossen")
  expect(preview.querySelector('[aria-label="Aufgabe bei 0:00"]')).not.toBeNull()

  const video = page.control<HTMLVideoElement>('[aria-label="Inhalt bearbeiten"] video')
  flushSync(() => {
    video.currentTime = 2
    video.dispatchEvent(new window.Event("timeupdate"))
  })
  page.clickButton("Auf 0:02 verschieben")
  expect(preview.querySelector('[aria-label="Aufgabe bei 0:00"]')).toBeNull()
  expect(preview.querySelector('[aria-label="Aufgabe bei 0:02"]')).not.toBeNull()

  page.click('[aria-label="Aufgabe löschen"]')
  expect(preview.textContent).toContain("0 von 3 Aufgaben abgeschlossen")
  expect(preview.querySelector('[aria-label="Aufgabe bei 0:02"]')).toBeNull()
})

test("selecting an exercise opens it in the preview, also after edits, without taking focus", () => {
  using page = mountEditorView(videoEditor(EditorMode.EditingContent))
  const preview = page.control('[aria-label="Lernvorschau"]')
  const select = '[aria-label="Inhalt bearbeiten"] [aria-label="Deine Gedanken bei 0:05"]'
  const expectOpen = () => {
    expect(preview.querySelector('[role="dialog"]')?.textContent).toContain("Was hast du gelernt?")
    expect(preview.querySelector("video")?.currentTime).toBe(5)
  }

  page.click(select)
  expectOpen()

  const title = page.control<HTMLInputElement>('[aria-label="Titel der Aufgabe"]')
  title.focus()
  page.click('[aria-label="Inhalt bearbeiten"] [data-child-id] input[type="checkbox"]')
  expectOpen()
  expect(document.activeElement).toBe(title)

  page.click('[aria-label="Lernvorschau"] [role="dialog"] header button')
  expect(preview.querySelector('[role="dialog"]')).toBeNull()
  page.click(select)
  expectOpen()
})

function videoEditor(mode: EditorMode) {
  return new Editor({
    ...schemas,
    schema: SingleElement,
    mode,
    initialContent: SingleElement.createSnapshot({ policy, element: firstVideo }),
  })
}
