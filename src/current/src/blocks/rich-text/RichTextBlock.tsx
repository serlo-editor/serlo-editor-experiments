import { EditorMode, useEditor } from "@editor/editor"
import { blockFromModel, BlockModel, richText } from "@editor/schema"

import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

const RichTextModel = BlockModel("text", {
  content: richText({ definition: proseRichTextDefinition }),
})

export const RichTextBlock = blockFromModel(RichTextModel, function RichTextBlockView({ value }) {
  const { mode } = useEditor()
  return (
    <RichTextField
      value={value.content}
      mode={mode === EditorMode.EditingContent ? "edit" : "view"}
    />
  )
})
