import { EditorMode } from "@editor/editor"
import type { StoredRichText } from "@editor/schema/rich-text"

import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

import styles from "./Exercises.module.css"

export function ExerciseBadge({
  label,
  help,
  editing,
}: {
  label: string
  help: string
  editing: boolean
}) {
  return (
    <details className={styles.badge} data-editing={editing}>
      <summary>
        {label} <span aria-label="Hilfe">?</span>
      </summary>
      <div>{help}</div>
    </details>
  )
}

export function Task({ task, mode }: { task: StoredRichText; mode: EditorMode }) {
  if (mode === EditorMode.EditingContent)
    return (
      <div>
        <h3 className={styles.title}>Aufgabenstellung</h3>
        <RichTextField label="Aufgabenstellung" value={task} mode="edit" />
      </div>
    )
  const { doc } = task.getEditor().state
  if (doc.childCount === 1 && doc.firstChild?.content.size === 0) return null
  return <RichTextField value={task} mode="view" />
}
