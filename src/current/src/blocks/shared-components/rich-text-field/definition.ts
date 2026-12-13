import { richTextDefinition } from "@editor/rich-text"

export const commonRichTextDefinition = richTextDefinition.block({
  marks: { bold: true, italic: true },
  blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true },
})
