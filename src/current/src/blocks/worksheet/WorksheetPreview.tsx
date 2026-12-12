import { type Editor, EditorMode, SerloEditor } from "@editor/editor"
import { useLayoutEffect, useState, useSyncExternalStore } from "react"

import { SyncedEditorPreview } from "../shared-components/synced-editor-preview"
import { createWorksheetEditor, type Worksheet, type WorksheetContent } from "./Worksheet.tsx"

import styles from "./WorksheetPreview.module.css"

export function WorksheetPreview({ editor }: { editor: Editor<typeof Worksheet> }) {
  return (
    <div className={styles.workspace}>
      <SyncedEditorPreview>
        <SerloEditor editor={editor} />
        <Preview source={editor} />
      </SyncedEditorPreview>
    </div>
  )
}

// Reset remounts this child only. Never pass the author's store, learner data or host callbacks.
function Preview({ source }: { source: Editor<typeof Worksheet> }) {
  const [preview, setPreview] = useState<ReturnType<typeof createWorksheetEditor>>()
  useLayoutEffect(() => {
    let current = createPreview(source.content.snapshot())
    setPreview(current)
    const unsubscribe = source.subscribe(() => {
      const previous = current
      current = createPreview(source.content.snapshot(), previous)
      setPreview(current)
      previous.dispose()
    })
    return () => {
      unsubscribe()
      current.dispose()
    }
  }, [source])
  return preview && <SimulatedHost editor={preview} />
}

function createPreview(
  content: WorksheetContent,
  previous?: ReturnType<typeof createWorksheetEditor>,
) {
  const editor = createWorksheetEditor({
    content,
    mode: previous?.mode ?? EditorMode.Answering,
    ...previous?.learnerSnapshot(),
    onSubmit: () => editor.setMode(EditorMode.GivingFeedback),
  })
  return editor
}

function SimulatedHost({ editor }: { editor: Editor }) {
  const mode = useSyncExternalStore(editor.subscribe, () => editor.mode)
  return (
    <>
      {mode === EditorMode.GivingFeedback && (
        <div className={styles.review}>
          <strong>Vorschau: Abgabe erhalten</strong>
          <button
            className={styles.release}
            type="button"
            onClick={() => editor.setMode(EditorMode.ViewingFeedback)}
          >
            Feedback freigeben
          </button>
        </div>
      )}
      {mode === EditorMode.ViewingFeedback && <strong>Vorschau: Freigegebenes Feedback</strong>}
      <SerloEditor editor={editor} />
    </>
  )
}
