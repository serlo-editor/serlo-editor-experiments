import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { FlatDocumentStore } from "@editor/store"

import { checkPractice } from "../arrangement/interaction.ts"
import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { SingleElement } from "../single-element/SingleElement.tsx"
import {
  blockingMarker,
  completedMarker,
  InteractiveVideo,
  orderedMarks,
} from "./InteractiveVideo.tsx"
import { firstVideo, secondVideo } from "./story-fixture.ts"
import { youtubeVideoId } from "./VideoPlayer.tsx"

function openVideo() {
  const editor = new Editor({
    schema: SingleElement,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    mode: EditorMode.Answering,
    initialSnapshot: {
      content: SingleElement.createSnapshot({
        policy: { type: "practice", retries: 1 },
        element: firstVideo,
      }),
      answers: {},
      feedbacks: {},
      attempts: {},
    },
  })
  const element = editor.content.element
  if (element.type !== "interactive-video") throw new Error("Expected interactive video")
  return { editor, children: element.marks.children().map((mark) => mark.child) }
}

test("ordered markers and earliest unfinished required marker gate seeks", () => {
  const marks = [...firstVideo.marks].reverse()
  expect(orderedMarks(marks).map((mark) => mark.child.id)).toEqual([
    "video-one-optional",
    "video-one-required",
    "video-one-free",
  ])
  expect(blockingMarker(marks, new Set(), 3)).toBeUndefined()
  expect(blockingMarker(marks, new Set(), 4)?.child.id).toBe("video-one-required")
  expect(blockingMarker(marks, new Set(["video-one-required"]), 6)?.child.id).toBe("video-one-free")
  expect(
    blockingMarker(marks, new Set(["video-one-required", "video-one-free"]), 6),
  ).toBeUndefined()
})

test("wrong and unconfirmed answers never complete a marker; checking affects only its child", () => {
  const { editor, children } = openVideo()
  try {
    const optional = children[0]!
    const required = children[1]!
    editor.answers.set(required.id, { type: "single-choice", selected: "required-six" })
    expect(completedMarker(required, editor)).toBe(false)
    expect(checkPractice({ items: [required], editor, retries: 1 })).toBe(true)
    expect(completedMarker(required, editor)).toBe(false)
    expect(editor.attempts.snapshot()).toEqual({ "video-one-required": 1 })

    editor.answers.set(required.id, { type: "single-choice", selected: "required-seven" })
    expect(checkPractice({ items: [required], editor, retries: 1 })).toBe(true)
    expect(completedMarker(required, editor)).toBe(true)
    expect(completedMarker(optional, editor)).toBe(false)
    expect(editor.attempts.snapshot()).toEqual({ "video-one-required": 2 })
  } finally {
    editor.dispose()
  }
})

test("free text completes only after a valid submission, independent of automatic attempts", () => {
  const { editor, children } = openVideo()
  try {
    const child = children[2]!
    editor.answers.set(child.id, { type: "free-text", value: "Hallo", submitted: false })
    expect(completedMarker(child, editor)).toBe(false)
    editor.answers.set(child.id, { type: "free-text", value: "Hi", submitted: true })
    expect(completedMarker(child, editor)).toBe(false)
    editor.answers.set(child.id, { type: "free-text", value: "Hallo", submitted: true })
    expect(completedMarker(child, editor)).toBe(true)
    expect(editor.attempts.snapshot()).toEqual({})
  } finally {
    editor.dispose()
  }
})

test("video marker schema rejects nested video and worksheet children", () => {
  const store = new FlatDocumentStore()
  try {
    for (const child of [
      firstVideo,
      {
        id: "worksheet-nested",
        type: "worksheet",
        policy: { type: "practice", retries: 0 },
        items: [],
      },
    ]) {
      expect(() =>
        InteractiveVideo.create(store, {
          ...secondVideo,
          marks: [{ ...secondVideo.marks[0]!, child }],
        } as never),
      ).toThrow(TypeError)
    }
  } finally {
    store.dispose()
  }
})

test("only actual YouTube URLs use the embedded player", () => {
  expect(youtubeVideoId("https://youtu.be/dQw4w9WgXcQ?t=3")).toBe("dQw4w9WgXcQ")
  expect(youtubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ")
  expect(youtubeVideoId("https://youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ")
  expect(youtubeVideoId("https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ")).toBeUndefined()
  expect(youtubeVideoId("https://example.com/movie.webm")).toBeUndefined()
})
