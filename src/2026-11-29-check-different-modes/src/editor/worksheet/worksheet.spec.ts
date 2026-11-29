import { expect, spyOn, test } from "bun:test"

import { record, string } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"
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
}

test("opens the initial content, answers, and feedback", () => {
  const store = new FlatDocumentStore()
  const worksheet = openWorksheet({ ...options, store, mode: WorksheetMode.ViewingFeedback })

  expect(worksheet.content.snapshot()).toBe("Question")
  expect(worksheet.answers.snapshot()).toEqual({ task: "Original" })
  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Pending" })
  worksheet.dispose()
  store.dispose()
})

test.each(Object.values(WorksheetMode))("%s allows changes to every section", (mode) => {
  const store = new FlatDocumentStore()
  const worksheet = openWorksheet({ ...options, store, mode })

  worksheet.content.set("Revised question")
  worksheet.answers.getOrCreate("task", () => "").set("Revised answer")
  worksheet.feedbacks.getOrCreate("task", () => "").set("Reviewed")

  expect(worksheet.content.snapshot()).toBe("Revised question")
  expect(worksheet.answers.snapshot()).toEqual({ task: "Revised answer" })
  expect(worksheet.feedbacks.snapshot()).toEqual({ task: "Reviewed" })
  worksheet.dispose()
  store.dispose()
})

test("publishes changes from all sections until unsubscribed", () => {
  const store = new FlatDocumentStore()
  const worksheet = openWorksheet({ ...options, store, mode: WorksheetMode.ViewingFeedback })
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
  store.dispose()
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
  const store = new FlatDocumentStore()
  const dispose = spyOn(store, "dispose")

  function SessionView() {
    const { worksheet, switchMode } = useWorksheetSession({
      ...options,
      mode: WorksheetMode.EditingContent,
      store,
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
    expect(dispose).not.toHaveBeenCalled()
  } finally {
    flushSync(() => reactRoot.unmount())
    store.dispose()
    await window.happyDOM.close()
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
})

test("disposing a worksheet detaches listeners without disposing the caller's store", () => {
  const store = new FlatDocumentStore()
  const dispose = spyOn(store, "dispose")
  const worksheet = openWorksheet({ ...options, store, mode: WorksheetMode.Answering })
  const revisions: number[] = []
  worksheet.subscribe(() => revisions.push(worksheet.getRevision()))

  worksheet.dispose()
  worksheet.answers.getOrCreate("task", () => "").set("Edited")

  expect(revisions).toEqual([])
  expect(worksheet.answers.snapshot()).toEqual({ task: "Edited" })
  expect(dispose).not.toHaveBeenCalled()
  store.dispose()
})
