import { EditorMode } from "@editor/editor"
import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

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
  content: {
    id: "empty",
    type: "text",
    content: { type: "doc", content: [{ type: "paragraph" }] },
  },
  mode: EditorMode.EditingContent,
})

export const Learner = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: EditorMode.Answering,
})
