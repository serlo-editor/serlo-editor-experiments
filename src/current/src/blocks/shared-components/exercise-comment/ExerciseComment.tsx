import { EditorMode, useEditor } from "@editor/editor"
import { hasContent } from "@editor/rich-text/has-content"
import { richText, type StoredValueOf } from "@editor/schema"
import { Plus } from "lucide-react"
import { useId, useState, type ReactNode } from "react"

import { proseRichTextDefinition } from "../rich-text-field/definition.ts"
import { RichTextField } from "../rich-text-field/RichTextField.tsx"
import { relativeTime } from "./relative-time.ts"

import styles from "./ExerciseComment.module.css"

export const exerciseComment = richText({ definition: proseRichTextDefinition })

/** Shows the comment after the exercise. Reviewers see the learner's part in a box. */
export function ExerciseReview({
  exerciseId,
  comment,
  start,
  children,
}: {
  exerciseId: string
  comment: StoredValueOf<typeof exerciseComment> | undefined
  start: (() => void) | undefined
  children: ReactNode
}) {
  const { mode, answers, answeredAt } = useEditor()
  const tooltip = useId()
  const reviewing = mode === EditorMode.GivingFeedback
  const answered = answers.get(exerciseId) !== undefined
  const time = answeredAt.get(exerciseId)?.get()

  return (
    <>
      {reviewing && !answered && <p className={styles.info}>Noch keine Antwort</p>}
      {reviewing && answered && time !== undefined && (
        <p className={styles.info}>
          Von <b>Schülerin</b>{" "}
          <time
            className={styles.time}
            dateTime={new Date(time).toISOString()}
            tabIndex={0}
            aria-describedby={tooltip}
          >
            {relativeTime(time)}
            <span id={tooltip} role="tooltip" className={styles.tooltip}>
              {dateFormat.format(time)} Uhr
            </span>
          </time>{" "}
          abgeschickt
        </p>
      )}
      <div className={reviewing ? styles.box : undefined}>{children}</div>
      <ExerciseComment comment={comment} start={start} />
    </>
  )
}

const dateFormat = new Intl.DateTimeFormat("de-DE", { dateStyle: "long", timeStyle: "short" })

function ExerciseComment({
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
    <div className={start ? styles.comment : styles.received}>
      <strong>{start ? "Rückmeldung" : "Rückmeldung von Frau Lehrerin"}</strong>
      <RichTextField
        value={comment}
        mode={start ? "edit" : "view"}
        label="Rückmeldung"
        autoFocus={started}
      />
    </div>
  )
}
