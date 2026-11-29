import type { BlockDefinition, SnapshotOf } from "@editor/schema"
import { Editor, SerloEditor, type WorksheetMode } from "@editor/worksheet"
import { useEffect, useState } from "react"

export function createEditorStory<Schema extends BlockDefinition>({
  schema,
  content,
  mode,
}: {
  schema: Schema
  content: SnapshotOf<Schema>
  mode: WorksheetMode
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
