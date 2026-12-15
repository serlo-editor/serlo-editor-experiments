import { createRichTextEditor, richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { copyGaps } from "@editor/rich-text/gaps"
import { richText } from "@editor/schema"

export const proseRichTextDefinition = richTextDefinition.block({
  marks: { bold: true, italic: true },
  blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true },
})

const gapDefinition = richTextDefinition.block({
  blocks: proseRichTextDefinition.config.blocks,
  marks: { ...proseRichTextDefinition.config.marks, gap: true },
})
export const gapText = richText({ definition: gapDefinition })
const gapSchema = createRichTextEditor({ definition: gapDefinition }).schema

export function gapDocument(content: RichTextJSON) {
  return gapSchema.nodeFromJSON(content)
}

export function duplicateGapText(content: RichTextJSON): RichTextJSON {
  return copyGaps(gapDocument(content)).toJSON()
}
