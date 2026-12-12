import { expect, test } from "bun:test"

import { Awareness } from "y-protocols/awareness"
import * as Y from "yjs"

import { createDocument } from "../schema/document"
import { YjsNodeStore } from "../storage"
import { describeWithStores } from "../test-utils/test-with-stores"
import { SingleChoice } from "./choice"
import { InteractiveVideo } from "./interactive-video"
import { TextInput } from "./text-input"
import {
  duplicateWorksheetChild,
  insertWorksheetItem,
  moveWorksheetItem,
  removeWorksheetItem,
  sortedWorksheetItems,
  Worksheet,
  type WorksheetItems,
} from "./worksheet"

const emptyTask = { type: "doc", content: [{ type: "paragraph" }] }
const inlineAnswer = {
  type: "doc",
  content: [{ type: "inlineBlock", content: [{ type: "text", text: "yes" }] }],
}

function examples() {
  return [
    SingleChoice.createUnit({
      task: emptyTask,
      options: [{ isCorrect: true, text: inlineAnswer }],
    }),
    TextInput.createUnit({ task: emptyTask, answers: [inlineAnswer] }),
  ]
}

describeWithStores("worksheet", (getStore) => {
  test("inserts, moves, and removes units without replacing their content", () => {
    const [choice, input] = examples()
    const document = createDocument(
      getStore(),
      Worksheet,
      Worksheet.createUnit({
        items: [
          { position: 0, child: choice! },
          { position: 1, child: input! },
        ],
      }),
    )
    const items = document.root.field("items")
    const order = () => sortedWorksheetItems(items).map((item) => item.field("child").id)
    const original = items.children()[0]!.field("child")
    if (original.type !== "single-choice") throw new Error("Expected single choice")
    const firstRichTextId = original.field("task").id

    moveWorksheetItem(items, input!.id, -1)
    expect(order()).toEqual([input!.id, choice!.id])
    const movedChoice = sortedWorksheetItems(items)[1]!.field("child")
    if (movedChoice.type !== "single-choice") throw new Error("Expected single choice")
    expect(movedChoice.field("task").id).toBe(firstRichTextId)

    moveWorksheetItem(items, input!.id, -1)
    expect(order()).toEqual([input!.id, choice!.id])

    const third = SingleChoice.createUnit({ task: emptyTask, options: [] })
    insertWorksheetItem(items, choice!.id, third)
    expect(order()).toEqual([input!.id, third.id, choice!.id])

    removeWorksheetItem(items, input!.id)
    expect(order()).toEqual([third.id, choice!.id])
  })

  test("duplicates exercise and nested video units with independent identities and rich text", () => {
    const [choice] = examples()
    const video = InteractiveVideo.createUnit({
      src: "https://example.org/video.mp4",
      marks: [
        { title: "Question", startTime: 10, autoOpen: true, mandatory: false, child: choice! },
      ],
    })
    const document = createDocument(
      getStore(),
      Worksheet,
      Worksheet.createUnit({ items: [{ position: 0, child: video }] }),
    )
    const items = document.root.field("items")
    const original = items.children()[0]!.field("child")
    const copy = duplicateWorksheetChild(original)

    insertWorksheetItem(items, null, copy)

    const snapshots = sortedWorksheetItems(items).map((item) => item.field("child").snapshot())
    expect(snapshots[0]?.type).toBe("interactive-video")
    expect(snapshots[1]?.type).toBe("interactive-video")
    expect(snapshots[1]?.id).not.toBe(video.id)
    if (snapshots[0]?.type !== "interactive-video" || snapshots[1]?.type !== "interactive-video")
      return
    expect(snapshots[1].marks[0]?.child.id).not.toBe(snapshots[0].marks[0]?.child.id)
    expect(snapshots[1].marks[0]?.child).toMatchObject({ type: "single-choice", task: emptyTask })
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
    const [choice, input] = examples()

    insertWorksheetItem(first.root.field("items"), null, choice!)
    insertWorksheetItem(second.root.field("items"), null, input!)
    const updateFirst = Y.encodeStateAsUpdate(firstDoc)
    const updateSecond = Y.encodeStateAsUpdate(secondDoc)
    Y.applyUpdate(firstDoc, updateSecond)
    Y.applyUpdate(secondDoc, updateFirst)

    const order = (items: WorksheetItems) =>
      sortedWorksheetItems(items).map((item) => item.field("child").id)
    const firstOrder = order(first.root.field("items"))
    expect(firstOrder).toHaveLength(2)
    expect(new Set(firstOrder)).toEqual(new Set([choice!.id, input!.id]))
    expect(order(second.root.field("items"))).toEqual(firstOrder)
  } finally {
    firstDoc.destroy()
    secondDoc.destroy()
  }
})
