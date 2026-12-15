import { expect, test } from "bun:test"

import { RichTextBlock } from "@editor/blocks/rich-text/RichTextBlock"
import { Worksheet } from "@editor/blocks/worksheet/Worksheet"
import { Editor } from "@editor/editor"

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

test("invalid model output leaves the entire worksheet unchanged", () => {
  const editor = createEditor()
  try {
    const original = editor.snapshot()
    expect(() =>
      applyDraft(editor, editor.getRevision(), { kind: "worksheet" }, [
        example,
        { type: "single-choice", options: ["A", "B"], correctIndex: 2 },
      ]),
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
