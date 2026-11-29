import { expect, spyOn, test } from "bun:test"

import { record, string } from "@editor/schema"
import { FlatNodeStore } from "@editor/store"
import { Window } from "happy-dom"
import { createElement } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { openWorksheet, useWorksheetSession, WorksheetMode } from "./worksheet.ts"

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

test.each(Object.values(WorksheetMode))("%s opens one store for the complete worksheet", (mode) => {
  let opened = 0
  const worksheet = openWorksheet({
    ...options,
    mode,
    createStore: () => {
      opened++
      return new FlatNodeStore()
    },
  })

  expect(opened).toBe(1)
  worksheet.dispose()
})

test("opens the initial content, answers, and feedback", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.ViewingFeedback })

  expect(worksheet.content.snapshot()).toBe("Question")
  expect(worksheet.answers.snapshot()).toEqual({ task: "Original" })
  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Pending" })
  worksheet.dispose()
})

test.each(Object.values(WorksheetMode))("%s allows changes to every section", (mode) => {
  const worksheet = openWorksheet({ ...options, mode })

  worksheet.content.set("Revised question")
  worksheet.answers.getOrCreate("task", () => "").set("Revised answer")
  worksheet.feedbacks.getOrCreate("task", () => "").set("Reviewed")

  expect(worksheet.content.snapshot()).toBe("Revised question")
  expect(worksheet.answers.snapshot()).toEqual({ task: "Revised answer" })
  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Reviewed" })
  worksheet.dispose()
})

test("publishes changes from all sections until unsubscribed", () => {
  const worksheet = openWorksheet({ ...options, mode: WorksheetMode.ViewingFeedback })
  const revisions: number[] = []
  const unsubscribe = worksheet.subscribe(() => revisions.push(worksheet.getRevision()))
  const initialRevision = worksheet.getRevision()

  worksheet.content.set("Revised question")
  const contentRevision = worksheet.getRevision()
  worksheet.answers.getOrCreate("task", () => "").set("Revised answer")
  const answersRevision = worksheet.getRevision()
  worksheet.feedbacks.getOrCreate("task", () => "").set("Reviewed")
  const feedbackRevision = worksheet.getRevision()

  expect(contentRevision).toBeGreaterThan(initialRevision)
  expect(answersRevision).toBeGreaterThan(contentRevision)
  expect(feedbackRevision).toBeGreaterThan(answersRevision)
  expect(revisions).toEqual([contentRevision, answersRevision, feedbackRevision])

  unsubscribe()
  worksheet.content.set("Second revision")

  expect(revisions).toHaveLength(3)
  worksheet.dispose()
})

test("switching modes keeps the same store and edited content", async () => {
  const window = new Window()
  const globals = new Map<string, PropertyDescriptor | undefined>()
  for (const key of ["window", "document", "navigator", "Node", "HTMLElement"]) {
    globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, {
      configurable: true,
      writable: true,
      value: Reflect.get(window, key),
    })
  }
  const host = document.createElement("div")
  document.body.append(host)
  const reactRoot = createRoot(host)
  let opened = 0

  function SessionView() {
    const { worksheet, switchMode } = useWorksheetSession({
      ...options,
      mode: WorksheetMode.EditingContent,
      createStore: () => {
        opened++
        return new FlatNodeStore()
      },
    })
    return createElement(
      "button",
      {
        onClick: () => {
          worksheet.content.set("Revised question")
          switchMode(WorksheetMode.Answering)
        },
      },
      `${worksheet.mode}: ${worksheet.content.snapshot()}`,
    )
  }

  try {
    flushSync(() => reactRoot.render(createElement(SessionView)))
    expect(host.textContent).toBe("editing-content: Question")

    flushSync(() => host.querySelector("button")?.click())

    expect(host.textContent).toBe("answering: Revised question")
    expect(opened).toBe(1)
  } finally {
    flushSync(() => reactRoot.unmount())
    await window.happyDOM.close()
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
})

test("disposing a worksheet releases its store", () => {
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
