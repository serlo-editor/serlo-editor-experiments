import { EditorMode, useEditor } from "@editor/editor"
import { block, richText } from "@editor/schema"

import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

export const RichTextBlock = block({
  type: "text",
  fields: { content: richText({ definition: proseRichTextDefinition }) },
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
