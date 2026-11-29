import { richTextDefinition } from "@editor/rich-text"

export const inlineRichTextDefinition = richTextDefinition.inline({
  marks: { bold: true, italic: true },
})

export const textContentRichTextDefinition = richTextDefinition.block({
  marks: { bold: true, italic: true },
  blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true },
})
