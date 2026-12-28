import { createRichTextEditor, richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { copyGaps } from "@editor/rich-text/gaps"
import { richText } from "@editor/schema"

export const proseRichTextDefinition = richTextDefinition.block({
  marks: { bold: true, italic: true, code: true, link: true },
  blocks: {
    paragraph: true,
    heading: true,
    orderedList: true,
    bulletList: true,
    codeBlock: true,
    math: true,
    spoiler: true,
    box: true,
    image: true,
    video: true,
    geogebra: true,
    table: true,
  },
})

/** Gaps mark plain text, so formulas and other atoms that cannot be blanked out stay excluded. */
const gapDefinition = richTextDefinition.block({
  marks: { bold: true, italic: true, gap: true },
  blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true, table: true },
})
export const gapText = richText({ definition: gapDefinition })
const gapSchema = createRichTextEditor({ definition: gapDefinition }).schema

export function gapDocument(content: RichTextJSON) {
  return gapSchema.nodeFromJSON(content)
}

export function duplicateGapText(content: RichTextJSON): RichTextJSON {
  return copyGaps(gapDocument(content)).toJSON()
}
