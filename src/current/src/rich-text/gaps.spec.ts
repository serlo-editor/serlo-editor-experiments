import { expect, test } from "bun:test"

import type { CommandAction } from "prosekit/core"
import { TextSelection } from "prosekit/pm/state"

import { richTextDefinition } from "./definition.ts"
import { createRichTextEditor } from "./editor.ts"
import { copyGaps, readGaps, updateGap } from "./gaps.ts"

test("splitting a gap leaves independent ranges and keeps the original ID on the first", () => {
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ marks: { gap: true }, blocks: { paragraph: true } }),
    defaultContent: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "NordSüd", marks: [{ type: "gap", attrs: { id: "direction" } }] },
          ],
        },
      ],
    },
  })
  const { state } = editor.state.applyTransaction(editor.state.tr.split(5))
  const gaps = readGaps(state.doc)

  expect(gaps.map(({ solution }) => solution)).toEqual(["Nord", "Süd"])
  expect(gaps[0]?.id).toBe("direction")
  expect(new Set(gaps.map(({ id }) => id)).size).toBe(2)
})

test("toggling with only a cursor removes the gap around it and nothing elsewhere", () => {
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ marks: { gap: true }, blocks: { paragraph: true } }),
    defaultContent: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Nord", marks: [{ type: "gap", attrs: { id: "north" } }] },
            { type: "text", text: " und " },
            { type: "text", text: "Süd", marks: [{ type: "gap", attrs: { id: "south" } }] },
          ],
        },
      ],
    },
  })
  const { commands }: { commands: Partial<Record<string, CommandAction>> } = editor

  placeCursor(7)
  expect(commands.toggleGap?.()).toBe(false)
  placeCursor(3)
  expect(commands.toggleGap?.()).toBe(true)

  expect(readGaps(editor.state.doc).map(({ id }) => id)).toEqual(["south"])
  expect(editor.state.doc.textContent).toBe("Nord und Süd")

  function placeCursor(position: number) {
    const { tr, doc } = editor.state
    editor.updateState(editor.state.apply(tr.setSelection(TextSelection.create(doc, position))))
  }
})

test("accepted answers belong to the gap at the cursor and survive copying", () => {
  const gap = (text: string) => ({
    type: "text",
    text,
    marks: [{ type: "gap", attrs: { id: text } }],
  })
  const editor = createRichTextEditor({
    definition: richTextDefinition.block({ marks: { gap: true }, blocks: { paragraph: true } }),
    defaultContent: {
      type: "doc",
      content: [
        { type: "paragraph", content: [gap("Nord"), { type: "text", text: " und " }, gap("Süd")] },
      ],
    },
  })
  const { doc, tr } = editor.state
  const state = editor.state.apply(tr.setSelection(TextSelection.create(doc, 3)))
  const renamed = state.apply(updateGap(state, { alternatives: ["Norden"] }))
  const changed = renamed.apply(updateGap(renamed, { acceptsSameValue: false }))

  expect(changed.selection.from).toBe(3)
  expect(readGaps(copyGaps(changed.doc))).toMatchObject([
    { solution: "Nord", alternatives: ["Norden"], acceptsSameValue: false },
    { solution: "Süd", alternatives: [], acceptsSameValue: true },
  ])
})
