import { Editor, SerloEditor, type EditorMode } from "@editor/editor"
import type { BlockDefinition, SnapshotOf } from "@editor/schema"
import { useEffect, useState } from "react"

export function createEditorStory<Schema extends BlockDefinition>({
  schema,
  content,
  mode,
}: {
  schema: Schema
  content: SnapshotOf<Schema>
  mode: EditorMode
}) {
  return function EditorStory() {
    const [editor, setEditor] = useState<Editor<Schema> | null>(null)

    useEffect(() => {
      const next = new Editor({ schema, mode, initialContent: content })
      setEditor(next)
      return () => next.dispose()
    }, [schema, content, mode])

    return editor ? <SerloEditor editor={editor} /> : null
  }
}
