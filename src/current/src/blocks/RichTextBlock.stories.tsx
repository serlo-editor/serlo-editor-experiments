import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { WorksheetMode } from "@editor/worksheet"

import { RichTextBlock } from "./RichTextBlock.tsx"
const example = {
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
}

const content = { id: "test", type: "text", content: example } satisfies SnapshotOf<
  typeof RichTextBlock
>

export const Authoring = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: WorksheetMode.EditingContent,
})

export const Learner = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: WorksheetMode.Answering,
})
