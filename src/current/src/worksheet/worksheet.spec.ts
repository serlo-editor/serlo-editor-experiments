import { expect, spyOn, test } from "bun:test"

import { record, string } from "@editor/schema"
import { FlatNodeStore } from "@editor/store"

import { openWorksheet, WorksheetMode } from "./worksheet.ts"

const options = {
  contentSchema: string(),
  answersSchema: record(string()),
  feedbacksSchema: record(string()),
  initialSnapshot: {
    content: "Question",
    answers: { task: "Original" },
    feedbacks: { task: "Pending" },
  },
  createStore: () => new FlatNodeStore(),
}

test.each([
  { mode: WorksheetMode.EditingContent, writableKind: "content" },
  { mode: WorksheetMode.Answering, writableKind: "answers" },
  { mode: WorksheetMode.GivingFeedback, writableKind: "feedbacks" },
  { mode: WorksheetMode.ViewingFeedback, writableKind: undefined },
])("$mode opens only its writable store", ({ mode, writableKind }) => {
  const openedKinds: string[] = []
  const worksheet = openWorksheet({
    ...options,
    mode,
    createStore: (kind) => {
      openedKinds.push(kind)
      return new FlatNodeStore()
    },
  })

  expect(worksheet.mode).toBe(mode)
  expect(openedKinds).toEqual(writableKind ? [writableKind] : [])
  worksheet.dispose()
})

test("exposes every initial snapshot while viewing feedback", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.ViewingFeedback })

  expect(worksheet.content.snapshot()).toBe("Question")
  expect(worksheet.answers.snapshot()).toEqual({ task: "Original" })
  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Pending" })
  worksheet.dispose()
})

test("editing content cannot change answers or feedback", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.EditingContent })

  worksheet.content.set("Revised question")

  expect(worksheet.content.snapshot()).toBe("Revised question")
  expect(() => worksheet.answers.getOrCreate("task", () => "").set("Changed")).toThrow()
  expect(() => worksheet.feedbacks.getOrCreate("task", () => "").set("Changed")).toThrow()
  worksheet.dispose()
})

test("answering cannot change content or feedback", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.Answering })

  worksheet.answers.getOrCreate("task", () => "").set("Revised answer")

  expect(worksheet.answers.snapshot()).toEqual({ task: "Revised answer" })
  expect(() => worksheet.content.set("Changed")).toThrow()
  expect(() => worksheet.feedbacks.getOrCreate("task", () => "").set("Changed")).toThrow()
  worksheet.dispose()
})

test("giving feedback cannot change content or answers", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.GivingFeedback })

  worksheet.feedbacks.getOrCreate("task", () => "").set("Reviewed")

  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Reviewed" })
  expect(() => worksheet.content.set("Changed")).toThrow()
  expect(() => worksheet.answers.getOrCreate("task", () => "").set("Changed")).toThrow()
  worksheet.dispose()
})

test("viewing feedback cannot change any worksheet data", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.ViewingFeedback })

  expect(() => worksheet.content.set("Changed")).toThrow()
  expect(() => worksheet.answers.getOrCreate("task", () => "").set("Changed")).toThrow()
  expect(() => worksheet.feedbacks.getOrCreate("task", () => "").set("Changed")).toThrow()
  worksheet.dispose()
})

test("publishes writable revisions until unsubscribed", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.Answering })
  const revisions: number[] = []
  const unsubscribe = worksheet.subscribe(() => revisions.push(worksheet.getRevision()))
  const initialRevision = worksheet.getRevision()

  worksheet.answers.getOrCreate("task", () => "").set("First")

  const firstRevision = worksheet.getRevision()
  expect(firstRevision).toBeGreaterThan(initialRevision)
  expect(revisions).toEqual([firstRevision])

  unsubscribe()
  worksheet.answers.getOrCreate("task", () => "").set("Second")

  expect(worksheet.getRevision()).toBeGreaterThan(firstRevision)
  expect(revisions).toEqual([firstRevision])
  worksheet.dispose()
})

test("disposing a worksheet releases its writable store", () => {
  const store = new FlatNodeStore()
  const dispose = spyOn(store, "dispose")
  const worksheet = openWorksheet({
    ...options,
    mode: WorksheetMode.Answering,
    createStore: () => store,
  })

  worksheet.dispose()

  expect(dispose).toHaveBeenCalledTimes(1)
})
