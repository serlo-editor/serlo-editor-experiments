import { expect, test } from "bun:test"

import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { createDocument } from "../schema/document"
import { YjsNodeStore } from "../storage"
import { describeWithStores } from "../test-utils/test-with-stores"
import { SingleChoice } from "./choice"
import { InteractiveVideo } from "./interactive-video"
import { TextInput } from "./text-input"
import { Worksheet } from "./worksheet"
import {
  duplicateWorksheetChild,
  insertWorksheetItem,
  moveWorksheetItem,
  removeWorksheetItem,
  sortedWorksheetItems,
  type WorksheetItems,
} from "./worksheet-items"

const emptyTask = { type: "doc", content: [{ type: "paragraph" }] }
const inlineAnswer = {
  type: "doc",
  content: [{ type: "inlineBlock", content: [{ type: "text", text: "yes" }] }],
}

function examples() {
  return {
    choice: SingleChoice.createUnit({
      task: emptyTask,
      options: [{ isCorrect: true, text: inlineAnswer }],
    }),
    input: TextInput.createUnit({ task: emptyTask, answers: [inlineAnswer] }),
  }
}

function childIds(items: WorksheetItems) {
  return sortedWorksheetItems(items).map((item) => item.field("child").id)
}

describeWithStores("worksheet", (getStore) => {
  test("inserts, moves, and removes units without replacing their content", () => {
    const { choice, input } = examples()
    const document = createDocument(
      getStore(),
      Worksheet,
      Worksheet.createUnit({
        items: [
          { position: 0, child: choice },
          { position: 1, child: input },
        ],
      }),
    )
    const items = document.root.field("items")
    const original = items.children()[0]!.field("child")
    if (original.type !== "single-choice") throw new Error("Expected single choice")
    const firstRichTextId = original.field("task").id

    moveWorksheetItem(items, input.id, -1)
    expect(childIds(items)).toEqual([input.id, choice.id])
    const movedChoice = sortedWorksheetItems(items)[1]!.field("child")
    if (movedChoice.type !== "single-choice") throw new Error("Expected single choice")
    expect(movedChoice.field("task").id).toBe(firstRichTextId)

    moveWorksheetItem(items, input.id, -1)
    expect(childIds(items)).toEqual([input.id, choice.id])

    const third = SingleChoice.createUnit({ task: emptyTask, options: [] })
    insertWorksheetItem(items, choice.id, third)
    expect(childIds(items)).toEqual([input.id, third.id, choice.id])

    removeWorksheetItem(items, input.id)
    expect(childIds(items)).toEqual([third.id, choice.id])
  })

  test("duplicates video questions with independent identities and rich-text documents", () => {
    const { choice } = examples()
    const video = InteractiveVideo.createUnit({
      src: "https://example.org/video.mp4",
      marks: [
        { title: "Question", startTime: 10, autoOpen: true, mandatory: false, child: choice },
      ],
    })
    const document = createDocument(
      getStore(),
      Worksheet,
      Worksheet.createUnit({ items: [{ position: 0, child: video }] }),
    )
    const items = document.root.field("items")
    const original = items.children()[0]!.field("child")

    insertWorksheetItem(items, null, duplicateWorksheetChild(original))

    const [first, second] = sortedWorksheetItems(items).map((item) => item.field("child"))
    if (first?.type !== "interactive-video" || second?.type !== "interactive-video") {
      throw new Error("Expected interactive videos")
    }
    const firstQuestion = first.field("marks").children()[0]!.field("child")
    const secondQuestion = second.field("marks").children()[0]!.field("child")
    if (firstQuestion.type !== "single-choice" || secondQuestion.type !== "single-choice") {
      throw new Error("Expected single choice questions")
    }
    expect(second.id).not.toBe(first.id)
    expect(secondQuestion.id).not.toBe(firstQuestion.id)
    expect(secondQuestion.field("task").id).not.toBe(firstQuestion.field("task").id)
    expect(secondQuestion.snapshot().task).toEqual(firstQuestion.snapshot().task)
  })

  test("re-spaces equal positions without losing units", () => {
    const { choice, input } = examples()
    const document = createDocument(
      getStore(),
      Worksheet,
      Worksheet.createUnit({
        items: [
          { position: 0, child: choice },
          { position: 0, child: input },
        ],
      }),
    )
    const items = document.root.field("items")
    const [firstId, secondId] = childIds(items)
    if (firstId === undefined || secondId === undefined) throw new Error("Expected two elements")
    const inserted = SingleChoice.createUnit({ task: emptyTask, options: [] })

    insertWorksheetItem(items, secondId, inserted)

    expect(childIds(items)).toEqual([firstId, inserted.id, secondId])
    expect(new Set(childIds(items))).toEqual(new Set([choice.id, input.id, inserted.id]))
  })
})

test("concurrent worksheet insertions converge on one visible order", () => {
  const firstDoc = new Y.Doc()
  const secondDoc = new Y.Doc()
  try {
    const first = createDocument(
      new YjsNodeStore({ doc: firstDoc, awareness: new Awareness(firstDoc) }),
      Worksheet,
      Worksheet.createUnit({ items: [] }),
    )
    Y.applyUpdate(secondDoc, Y.encodeStateAsUpdate(firstDoc))
    const second = createDocument(
      new YjsNodeStore({ doc: secondDoc, awareness: new Awareness(secondDoc) }),
      Worksheet,
      Worksheet.createUnit({ items: [] }),
    )
    const { choice, input } = examples()

    insertWorksheetItem(first.root.field("items"), null, choice)
    insertWorksheetItem(second.root.field("items"), null, input)
    const updateFirst = Y.encodeStateAsUpdate(firstDoc)
    const updateSecond = Y.encodeStateAsUpdate(secondDoc)
    Y.applyUpdate(firstDoc, updateSecond)
    Y.applyUpdate(secondDoc, updateFirst)

    const firstOrder = childIds(first.root.field("items"))
    expect(firstOrder).toHaveLength(2)
    expect(new Set(firstOrder)).toEqual(new Set([choice.id, input.id]))
    expect(childIds(second.root.field("items"))).toEqual(firstOrder)
  } finally {
    firstDoc.destroy()
    secondDoc.destroy()
  }
})
