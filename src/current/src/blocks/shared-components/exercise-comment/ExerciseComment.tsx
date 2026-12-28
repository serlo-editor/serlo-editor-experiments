import { hasContent } from "@editor/rich-text/has-content"
import { richText, type StoredValueOf } from "@editor/schema"
import { Plus } from "lucide-react"
import { useState } from "react"

import { proseRichTextDefinition } from "../rich-text-field/definition.ts"
import { RichTextField } from "../rich-text-field/RichTextField.tsx"

import styles from "./ExerciseComment.module.css"

export const exerciseComment = richText({ definition: proseRichTextDefinition })

export function ExerciseComment({
  comment,
  start,
}: {
  comment: StoredValueOf<typeof exerciseComment> | undefined
  start: (() => void) | undefined
}) {
  const [started, setStarted] = useState(false)

  if (start && !comment) {
    return (
      <button
        type="button"
        className={styles.start}
        onClick={() => {
          setStarted(true)
          start()
        }}
      >
        <Plus aria-hidden="true" size={20} /> Rückmeldung schreiben
      </button>
    )
  }
  if (!comment || (!start && !hasContent(comment.getEditor().state.doc))) return null

  return (
    <div className={styles.comment}>
      <strong>Rückmeldung</strong>
      <RichTextField
        value={comment}
        mode={start ? "edit" : "view"}
        label="Rückmeldung"
        autoFocus={started}
      />
    </div>
  )
}
