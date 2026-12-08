import { EditorMode, useEditor } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"

import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

export const RichTextBlock = block({
  type: "text",
  fields: {
    content: richText({
      definition: richTextDefinition.block({
        marks: { bold: true, italic: true },
        blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true },
      }),
    }),
  },
  render: function RichTextBlockView({ value }) {
    const { mode } = useEditor()
    return (
      <RichTextField
        value={value.content}
        mode={mode === EditorMode.EditingContent ? "edit" : "view"}
      />
    )
  },
})
