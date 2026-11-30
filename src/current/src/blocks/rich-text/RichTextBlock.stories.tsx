import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { block, BlockView, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { useEffect, useState } from "react"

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

const twoTexts = block({
  type: "two-texts",
  fields: { first: RichTextBlock, second: RichTextBlock },
  render: ({ value }) => <TwoTexts first={value.first} second={value.second} />,
})

function TwoTexts({
  first,
  second,
}: {
  first: ReturnType<typeof RichTextBlock.bind>
  second: ReturnType<typeof RichTextBlock.bind>
}) {
  const [showFirst, setShowFirst] = useState(true)
  return (
    <div>
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setShowFirst(false)}
      >
        Remove first
      </button>
      {showFirst && <BlockView value={first} />}
      <BlockView value={second} />
    </div>
  )
}

export const FocusOrdering = createEditorStory({
  schema: twoTexts,
  content: twoTexts.defaultValue(),
  mode: EditorMode.EditingContent,
})

export function SwitchingModes() {
  const [editor] = useState(() => new Editor({ schema: RichTextBlock, initialContent: content }))
  useEffect(() => () => editor.dispose(), [editor])
  return (
    <>
      <button type="button" onClick={() => editor.setMode(EditorMode.Answering)}>
        Answering mode
      </button>
      <SerloEditor editor={editor} />
    </>
  )
}

export const Learner = createEditorStory({
  schema: RichTextBlock,
  content,
  mode: EditorMode.Answering,
})
