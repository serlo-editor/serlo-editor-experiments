import { Editor, EditorMode, SerloEditor, type EditorOptions } from "@editor/editor"
import type { AnySchema, BlockDefinition } from "@editor/schema"
import type { NodeRefs } from "@editor/store"
import { useEffect, useState, useSyncExternalStore } from "react"

import styles from "./editor-story.module.css"

const modeLabels = {
  [EditorMode.EditingContent]: "Authoring",
  [EditorMode.Answering]: "Answering",
  [EditorMode.GivingFeedback]: "Giving feedback",
  [EditorMode.ViewingFeedback]: "Viewing feedback",
} satisfies Record<EditorMode, string>

export function createEditorStory<
  Schema extends BlockDefinition,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
>(options: EditorOptions<Schema, NodeRefs, Answers, Feedbacks>) {
  return function EditorStory() {
    const [editor, setEditor] = useState<Editor | null>(null)

    useEffect(() => {
      const next = new Editor(options)
      setEditor(next)
      return () => next.dispose()
    }, [])

    return editor ? (
      <>
        <StoryModeControls editor={editor} />
        <div data-editor-story-content>
          <SerloEditor editor={editor} />
        </div>
        <StoryDebugPanel editor={editor} />
      </>
    ) : null
  }
}

function StoryModeControls({ editor }: { editor: Editor }) {
  const mode = useSyncExternalStore(editor.subscribe, () => editor.mode)

  return (
    <div role="group" aria-label="Story mode" className={styles.controls}>
      <span className={styles.label}>Story mode</span>
      {Object.values(EditorMode).map((value) => (
        <button
          key={value}
          type="button"
          data-story-mode={value}
          aria-pressed={mode === value}
          onClick={() => editor.setMode(value)}
        >
          {modeLabels[value]}
        </button>
      ))}
    </div>
  )
}

function StoryDebugPanel({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)

  return (
    <details className={styles.debug}>
      <summary>Debug: stored document</summary>
      <pre>{JSON.stringify(editor.snapshot(), null, 2)}</pre>
    </details>
  )
}
