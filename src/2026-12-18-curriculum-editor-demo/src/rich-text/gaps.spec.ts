import { expect, test } from "bun:test"

import { richTextDefinition } from "./definition.ts"
import { createRichTextEditor } from "./editor.ts"
import { readGaps } from "./gaps.ts"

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
