import { EditorMode } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { RichTextBlock } from "./RichTextBlock.tsx"

const content = {
  id: "test",
  type: "text",
  content: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Rich text" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Write " },
          { type: "text", marks: [{ type: "bold" }], text: "formatted" },
          { type: "text", text: " learning content." },
        ],
      },
    ],
  },
} satisfies SnapshotOf<typeof RichTextBlock>

export const Authoring = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: EditorMode.EditingContent,
})

export const EmptyAuthoring = createEditorStory({
  schema: RichTextBlock,
  content: RichTextBlock.defaultValue(),
  mode: EditorMode.EditingContent,
})

export const Learner = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: EditorMode.Answering,
})

const text = richText({ definition: richTextDefinition.block({ blocks: { paragraph: true } }) })
const mixedModesSchema = block({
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
  schema: mixedModesSchema,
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
