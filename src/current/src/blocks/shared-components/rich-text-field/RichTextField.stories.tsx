import { EditorMode } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { RichTextField } from "./RichTextField.tsx"

const text = richText({ definition: richTextDefinition.block({ blocks: { paragraph: true } }) })
const schema = block({
  type: "two-texts",
  fields: { reference: text, editable: text },
  render: ({ value }) => (
    <>
      <section aria-label="Reference text">
        <RichTextField value={value.reference} mode="view" />
      </section>
      <section aria-label="Editable text">
        <RichTextField value={value.editable} mode="edit" />
      </section>
    </>
  ),
})

export const MixedModes = createEditorStory({
  schema,
  mode: EditorMode.EditingContent,
  content: {
    id: "mixed-modes",
    type: "two-texts",
    reference: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Read this" }] }],
    },
    editable: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Edit this" }] }],
    },
  },
})
