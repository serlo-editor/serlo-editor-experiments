import { expect, test } from "bun:test"

import { RichTextBlock } from "@editor/blocks/rich-text/RichTextBlock"
import { gapDocument } from "@editor/blocks/shared-components/rich-text-field/definition"
import { Worksheet } from "@editor/blocks/worksheet/Worksheet"
import { Editor } from "@editor/editor"
import { readGaps } from "@editor/rich-text/gaps"

import { applyDraft } from "./worksheet-edits.ts"

const intro = RichTextBlock.createSnapshot({
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Manual introduction" }] }],
  },
})
const conclusion = RichTextBlock.defaultValue()
const example = { type: "text", paragraphs: ["A worked example"] }

test("a worksheet prompt replaces the items with editable choice content without resetting policy", () => {
  const editor = createEditor()
  try {
    applyDraft(editor, editor.getRevision(), { kind: "worksheet" }, [
      {
        type: "single-choice",
        question: "How many halves make a whole?",
        options: ["One", "Two"],
        correctIndex: 1,
      },
    ])

    expect(editor.snapshot().content).toMatchObject({
      policy: { type: "practice", retries: 2 },
      items: [
        {
          type: "single-choice",
          options: [
            { text: "One", correct: false },
            { text: "Two", correct: true },
          ],
        },
      ],
    })
  } finally {
    editor.dispose()
  }
})

test("multiple-choice drafts mark every specified answer in option order", () => {
  const editor = createEditor()
  try {
    applyDraft(editor, editor.getRevision(), { kind: "worksheet" }, [
      {
        type: "multiple-choice",
        question: "Which are even?",
        options: ["2", "3", "4"],
        correctIndices: [2, 0],
      },
    ])

    expect(editor.snapshot().content.items).toMatchObject([
      {
        type: "multiple-choice",
        options: [
          { text: "2", correct: true },
          { text: "3", correct: false },
          { text: "4", correct: true },
        ],
      },
    ])
  } finally {
    editor.dispose()
  }
})

test("gap drafts preserve surrounding text and create distinct answer slots", () => {
  const editor = createEditor()
  try {
    applyDraft(editor, editor.getRevision(), { kind: "worksheet" }, [
      {
        type: "fill-in-the-blank",
        parts: [
          { text: "One half plus " },
          { gap: "one half" },
          { text: " makes " },
          { gap: "one whole" },
          { text: "." },
        ],
      },
    ])

    const [item] = editor.snapshot().content.items
    if (item?.type !== "fill-in-the-blank") throw new Error("Missing gap exercise")
    const doc = gapDocument(item.content)
    const gaps = readGaps(doc)
    expect(doc.textContent).toBe("One half plus one half makes one whole.")
    expect(gaps.map((gap) => gap.solution)).toEqual(["one half", "one whole"])
    expect(new Set(gaps.map((gap) => gap.id)).size).toBe(2)
  } finally {
    editor.dispose()
  }
})

test("targeted prompts replace or insert at the chosen position without changing other items", () => {
  const editor = createEditor()
  try {
    applyDraft(editor, editor.getRevision(), { kind: "insert", beforeId: conclusion.id }, [example])
    const inserted = editor.snapshot().content.items[1]
    if (!inserted) throw new Error("Missing inserted item")
    expect(inserted).toMatchObject({
      type: "text",
      content: { content: [{ content: [{ text: "A worked example" }] }] },
    })
    expect(editor.snapshot().content.items).toEqual([intro, inserted, conclusion])

    applyDraft(editor, editor.getRevision(), { kind: "replace", id: conclusion.id }, [
      { type: "text", paragraphs: ["New ending"] },
    ])
    expect(editor.snapshot().content.items).toEqual([
      intro,
      inserted,
      expect.objectContaining({
        type: "text",
        content: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "New ending" }] }],
        },
      }),
    ])
  } finally {
    editor.dispose()
  }
})

test.each([
  { type: "single-choice", question: "Pick one", options: ["A", "B"], correctIndex: 2 },
  { type: "multiple-choice", question: "Pick all", options: ["A", "B"], correctIndices: [0, 0] },
  { type: "fill-in-the-blank", parts: [{ text: "There is no gap here." }] },
])("invalid $type draft leaves the entire worksheet unchanged", (invalidItem) => {
  const editor = createEditor()
  try {
    const original = editor.snapshot()
    expect(() =>
      applyDraft(editor, editor.getRevision(), { kind: "worksheet" }, [example, invalidItem]),
    ).toThrow()
    expect(editor.snapshot()).toEqual(original)
  } finally {
    editor.dispose()
  }
})

test("a response based on an older snapshot does not overwrite intervening edits", () => {
  const editor = createEditor()
  try {
    const revision = editor.getRevision()
    editor.content.items.remove(conclusion.id)

    expect(() => applyDraft(editor, revision, { kind: "worksheet" }, [example])).toThrow()
    expect(editor.snapshot().content.items).toEqual([intro])
  } finally {
    editor.dispose()
  }
})

function createEditor() {
  return new Editor({
    schema: Worksheet,
    initialContent: Worksheet.createSnapshot({
      policy: { type: "practice", retries: 2 },
      items: [intro, conclusion],
    }),
  })
}
