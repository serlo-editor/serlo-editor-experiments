import { EditorMode } from "@editor/editor"
import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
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
  schema: SingleElement,
  initialContent: { ...SingleElement.defaultValue(), element: content },
  mode: EditorMode.EditingContent,
})

export const EmptyAuthoring = createEditorStory({
  schema: SingleElement,
  mode: EditorMode.EditingContent,
})

export const Learner = createEditorStory({
  schema: RichTextBlock,
  initialContent: content,
  mode: EditorMode.Answering,
})
