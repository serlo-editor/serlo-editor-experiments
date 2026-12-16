import { EditorMode } from "@editor/editor"
import { count, exercise, richText, string, boolean, type StoredValueOf } from "@editor/schema"
import { CheckCheck } from "lucide-react"
import { useId, useState } from "react"

import {
  ExerciseComment,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

import styles from "./FreeText.module.css"

const taskSchema = richText({ definition: proseRichTextDefinition })
const minimumSchema = count()

export function remainingCharacters(value: string, minimum: number): number {
  return Math.max(0, minimum - value.trim().length)
}

export function canSubmitFreeText(value: string, minimum: number): boolean {
  return value.trim().length > 0 && remainingCharacters(value, minimum) === 0
}

export const FreeText = exercise({
  unit: { type: "free-text", fields: { task: taskSchema, minLength: minimumSchema } },
  answer: { fields: { value: string(), submitted: boolean() } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ minLength }, { value, submitted }) =>
    submitted && canSubmitFreeText(value, minLength),
  render({ mode, unit, answer, feedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <Authoring task={unit.task} minLength={unit.minLength} />

    return (
      <Learner
        task={unit.task}
        minLength={unit.minLength.get()}
        value={answer?.value ?? ""}
        submitted={answer?.submitted ?? false}
        onAnswer={setAnswer && ((value) => setAnswer({ value, submitted: false }))}
        onSubmit={setAnswer && (() => setAnswer({ value: answer?.value ?? "", submitted: true }))}
        comment={feedback?.comment}
        startFeedback={
          setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))
        }
      />
    )
  },
})

function Authoring({
  task,
  minLength,
}: {
  task: StoredValueOf<typeof taskSchema>
  minLength: StoredValueOf<typeof minimumSchema>
}) {
  const title = useId()
  const taskLabel = useId()
  const minimumLabel = useId()
  const [draft, setDraft] = useState<string | null>(null)

  return (
    <section aria-labelledby={title} className={styles.author}>
      <Badge id={title} help="Lernende schreiben eine freie Antwort." />
      <div role="group" aria-labelledby={taskLabel} className={styles.group}>
        <h3 id={taskLabel} className={styles.fieldLabel}>
          Aufgabenstellung
        </h3>
        <RichTextField value={task} mode="edit" />
      </div>
      <div className={styles.group}>
        <label htmlFor={minimumLabel} className={styles.fieldLabel}>
          Mindestlänge der Antwort
        </label>
        <p className={styles.hint} id={`${minimumLabel}-hint`}>
          Erst ab dieser Länge können Lernende ihre Antwort abschicken. 0 bedeutet keine
          Mindestlänge, aber eine leere Antwort kann nicht abgeschickt werden.
        </p>
        <div className={styles.minimum}>
          <input
            id={minimumLabel}
            aria-describedby={`${minimumLabel}-hint`}
            type="number"
            min="0"
            step="10"
            value={draft ?? minLength.get()}
            onChange={(event) => {
              const text = event.currentTarget.value
              setDraft(text)
              const number = Number(text)
              if (text !== "" && Number.isSafeInteger(number) && number >= 0) minLength.set(number)
            }}
            onBlur={() => {
              setDraft(null)
            }}
          />
          <span>Zeichen</span>
        </div>
      </div>
    </section>
  )
}

function Learner({
  task,
  minLength,
  value,
  submitted,
  onAnswer,
  onSubmit,
  comment,
  startFeedback,
}: {
  task: StoredValueOf<typeof taskSchema>
  minLength: number
  value: string
  submitted: boolean
  onAnswer: ((value: string) => void) | undefined
  onSubmit: (() => void) | undefined
  comment: StoredValueOf<typeof exerciseComment> | undefined
  startFeedback: (() => void) | undefined
}) {
  const title = useId()
  const countId = useId()
  const length = value.trim().length
  const missing = remainingCharacters(value, minLength)
  const canEdit = Boolean(onAnswer) && !submitted
  const canSubmit = canEdit && canSubmitFreeText(value, minLength)

  const { doc } = task.getEditor().state
  const hasTask = !(doc.childCount === 1 && doc.firstChild?.content.size === 0)

  return (
    <section aria-labelledby={title} className={styles.learner}>
      <Badge id={title} help="Schreibe deine Antwort in das Feld." />
      {hasTask && (
        <div className={styles.prompt}>
          <RichTextField value={task} mode="view" />
        </div>
      )}
      <label className={styles.response}>
        <span className={styles.visuallyHidden}>Deine Antwort</span>
        <textarea
          aria-label="Deine Antwort"
          aria-describedby={countId}
          placeholder="Schreibe deine Antwort"
          value={value}
          readOnly={!canEdit}
          onChange={(event) => {
            if (canEdit) onAnswer?.(event.currentTarget.value)
          }}
        />
      </label>
      <p id={countId} className={styles.counter} aria-live="polite">
        {missing > 0 ? `Noch ${missing} Zeichen` : `${length} Zeichen`}
      </p>
      <ExerciseComment
        comment={comment}
        start={startFeedback && submitted ? startFeedback : undefined}
      />
      {(submitted || onSubmit) && (
        <div className={styles.action} data-submitted={submitted || undefined}>
          {submitted ? (
            <p role="status" className={styles.receipt}>
              🥳 Danke für deine Antwort!
            </p>
          ) : (
            <button type="button" disabled={!canSubmit} onClick={() => canSubmit && onSubmit?.()}>
              <CheckCheck aria-hidden="true" size={20} />
              Abschicken
            </button>
          )}
        </div>
      )}
    </section>
  )
}

function Badge({ id, help }: { id: string; help: string }) {
  return (
    <span id={id} className={styles.badge}>
      Freitext
      <span className={styles.badgeHelp} role="img" aria-label={help} title={help}>
        ?
      </span>
    </span>
  )
}
