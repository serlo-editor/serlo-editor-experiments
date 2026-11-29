import { array } from "@editor/schema"
import { Editor, SerloEditor, WorksheetMode } from "@editor/worksheet"
import { useEffect, useState } from "react"

import { RichTextBlock } from "./RichTextBlock.tsx"

const schema = array(RichTextBlock)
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

function RichTextStory({ mode }: { mode: WorksheetMode }) {
  const [editor, setEditor] = useState<Editor<typeof schema> | null>(null)
  useEffect(() => {
    const next = new Editor({
      schema,
      mode,
      initialContent: [{ ...RichTextBlock.defaultValue(), content: example }],
    })
    setEditor(next)
    return () => next.dispose()
  }, [mode])
  return editor ? <SerloEditor editor={editor} /> : null
}

export function Authoring() {
  return <RichTextStory mode={WorksheetMode.EditingContent} />
}

export function Learner() {
  return <RichTextStory mode={WorksheetMode.Answering} />
}
