import { expect, expectTypeOf, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { openRoot } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"
import { describeWithStores } from "@editor/test-utils"

import { checkPractice } from "../arrangement/interaction.ts"
import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { SingleElement } from "../single-element/SingleElement.tsx"
import { blockingMarker, completedMarker, InteractiveVideo } from "./InteractiveVideo.tsx"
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

describeWithStores("the bound interactive video", (getStore) => {
  test("orders current markers by time and ID without reordering saved data", () => {
    const saved = { ...firstVideo, marks: [...firstVideo.marks].reverse() }
    const video = openRoot(getStore(), InteractiveVideo, saved)

    expectTypeOf(video.definition).toEqualTypeOf<typeof InteractiveVideo>()
    expectTypeOf<
      Parameters<typeof InteractiveVideo.render>[0]["value"]["definition"]
    >().toEqualTypeOf<typeof InteractiveVideo>()
    expect(video.definition).toBe(InteractiveVideo)
    expect(video.orderedMarkers().map((mark) => mark.child.id)).toEqual([
      "video-one-optional",
      "video-one-required",
      "video-one-free",
    ])

    const last = video.orderedMarkers().find((mark) => mark.child.id === "video-one-free")
    if (!last) throw new Error("Missing free-text marker")
    last.time.set(3)

    expect(video.orderedMarkers().map((mark) => mark.child.id)).toEqual([
      "video-one-optional",
      "video-one-free",
      "video-one-required",
    ])
    expect(video.snapshot().marks.map((mark) => mark.child.id)).toEqual([
      "video-one-free",
      "video-one-required",
      "video-one-optional",
    ])
  })
})

test("earliest unfinished required marker gates seeks", () => {
  const marks = [...firstVideo.marks].reverse()
  expect(blockingMarker(marks, new Set(), 3)).toBeUndefined()
  expect(blockingMarker(marks, new Set(), 4)?.child.id).toBe("video-one-required")
  expect(blockingMarker(marks, new Set(["video-one-required"]), 6)?.child.id).toBe("video-one-free")
  expect(
    blockingMarker(marks, new Set(["video-one-required", "video-one-free"]), 6),
  ).toBeUndefined()
})

test("an unchecked correct answer does not complete a marker", () => {
  const { editor, children } = openVideo()
  try {
    const required = children.find((child) => child.id === "video-one-required")
    if (!required) throw new Error("Missing required marker")
    editor.answers.set(required.id, { type: "single-choice", selected: "required-seven" })
    expect(completedMarker(required, editor)).toBe(false)

    checkPractice({ items: [required], editor, retries: 1 })
    expect(completedMarker(required, editor)).toBe(true)
  } finally {
    editor.dispose()
  }
})

test("free text completes only after a valid submission", () => {
  const { editor, children } = openVideo()
  try {
    const child = children[2]!
    editor.answers.set(child.id, { type: "free-text", value: "Hallo", submitted: false })
    expect(completedMarker(child, editor)).toBe(false)
    editor.answers.set(child.id, { type: "free-text", value: "Hi", submitted: true })
    expect(completedMarker(child, editor)).toBe(false)
    editor.answers.set(child.id, { type: "free-text", value: "Hallo", submitted: true })
    expect(completedMarker(child, editor)).toBe(true)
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
