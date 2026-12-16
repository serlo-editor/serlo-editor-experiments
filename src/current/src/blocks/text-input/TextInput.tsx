import { EditorMode } from "@editor/editor"
import { array, exercise, richText, string, type StoredValueOf } from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState } from "react"

import {
  ExerciseComment,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

import styles from "./TextInput.module.css"

const taskSchema = richText({ definition: proseRichTextDefinition })
const answersSchema = array(string())

export function normalizeTextAnswer(value: string): string {
  return value.trim().replace(/\s+/gu, " ").toLowerCase()
}

export function evaluateTextAnswer(value: string, accepted: readonly string[]): boolean {
  const normalized = normalizeTextAnswer(value)
  return (
    normalized !== "" &&
    accepted.some((answer) => {
      const key = normalizeTextAnswer(answer)
      return key !== "" && key === normalized
    })
  )
}

export const TextInput = exercise({
  unit: { type: "text-input", fields: { task: taskSchema, answers: answersSchema } },
  answer: { fields: { value: string() } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ answers }, { value }) =>
    normalizeTextAnswer(value) !== "" &&
    answers.some((answer) => normalizeTextAnswer(answer) !== ""),
  prepareEvaluation:
    ({ answers }, { value }) =>
    () => ({ correct: evaluateTextAnswer(value, answers) }),
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <Authoring task={unit.task} answers={unit.answers} />

    return (
      <Learner
        task={unit.task}
        value={answer?.value ?? ""}
        automaticFeedback={automaticFeedback}
        onChange={setAnswer && ((value) => setAnswer({ value }))}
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
  answers,
}: {
  task: StoredValueOf<typeof taskSchema>
  answers: StoredValueOf<typeof answersSchema>
}) {
  const title = useId()
  const taskLabel = useId()
  const [removed, setRemoved] = useState<{ index: number; value: string }>()
  const focusIndex = useRef<number | null>(null)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const addButton = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (focusIndex.current === null) return
    ;(inputs.current[focusIndex.current] ?? addButton.current)?.focus()
    focusIndex.current = null
  })

  function insert(index: number, value = "") {
    focusIndex.current = index
    answers.insert(index, value)
  }

  function remove(index: number) {
    const row = answers.children()[index]
    if (!row) return
    setRemoved({ index, value: row.get() })
    focusIndex.current = index < answers.length - 1 ? index : index - 1
    answers.remove(index)
  }

  return (
    <section aria-labelledby={title} className={styles.author}>
      <p className={styles.type} id={title}>
        Texteingabe
        <span
          className={styles.help}
          role="img"
          aria-label="Lernende tippen ihre Antwort ein."
          title="Lernende tippen ihre Antwort ein."
        >
          ?
        </span>
      </p>
      <div role="group" aria-labelledby={taskLabel} className={styles.group}>
        <h3 id={taskLabel} className={styles.fieldLabel}>
          Aufgabenstellung
        </h3>
        <RichTextField value={task} mode="edit" />
      </div>
      <fieldset className={styles.answers}>
        <legend className={styles.fieldLabel}>Richtige Antworten</legend>
        <p className={styles.hint}>
          Jede dieser Eingaben wird als richtig gewertet. Groß- und Kleinschreibung zählt nicht.
          Mehrfache und äußere Leerzeichen werden ignoriert.
        </p>
        <ul className={styles.rows}>
          {answers.map((answer, index) => (
            <li className={styles.row} key={index}>
              <input
                ref={(input) => {
                  inputs.current[index] = input
                }}
                aria-label={`Richtige Antwort ${index + 1}`}
                value={answer.get()}
                onChange={(event) => answer.set(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || event.repeat) return
                  if (event.key === "Enter" && event.currentTarget.value.trim()) {
                    event.preventDefault()
                    insert(index + 1)
                  } else if (event.key === "Backspace" && event.currentTarget.value === "") {
                    event.preventDefault()
                    remove(index)
                  }
                }}
              />
              <button
                type="button"
                aria-label={`Richtige Antwort ${index + 1} löschen`}
                title="Antwort löschen"
                onClick={() => remove(index)}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <button type="button" ref={addButton} onClick={() => insert(answers.length)}>
            <Plus size={20} aria-hidden="true" /> Weitere Antwort hinzufügen
          </button>
          {removed && (
            <button
              type="button"
              onClick={() => {
                insert(Math.min(removed.index, answers.length), removed.value)
                setRemoved(undefined)
              }}
            >
              Löschen rückgängig machen
            </button>
          )}
        </div>
      </fieldset>
    </section>
  )
}

function Learner({
  task,
  value,
  automaticFeedback,
  onChange,
  comment,
  startFeedback,
}: {
  task: StoredValueOf<typeof taskSchema>
  value: string
  automaticFeedback: { correct: boolean } | undefined
  onChange: ((value: string) => void) | undefined
  comment: StoredValueOf<typeof exerciseComment> | undefined
  startFeedback: (() => void) | undefined
}) {
  const title = useId()
  return (
    <section aria-labelledby={title} className={styles.learner}>
      <p className={styles.pill} id={title}>
        Texteingabe
        <span
          className={styles.help}
          role="img"
          aria-label="Tippe deine Antwort in das Feld."
          title="Tippe deine Antwort in das Feld."
        >
          ?
        </span>
      </p>
      <p className={styles.hint}>Tippe deine Antwort in das Feld.</p>
      {task.getEditor().state.doc.textContent.trim() && (
        <div className={styles.prompt}>
          <RichTextField value={task} mode="view" />
        </div>
      )}
      <label
        className={styles.response}
        data-result={
          automaticFeedback ? (automaticFeedback.correct ? "Richtig" : "Falsch") : undefined
        }
      >
        <span className={styles.visuallyHidden}>Deine Antwort</span>
        <input
          type="text"
          aria-label="Deine Antwort"
          placeholder="Tippe deine Antwort"
          autoComplete="off"
          value={value}
          readOnly={!onChange}
          onChange={(event) => onChange?.(event.currentTarget.value)}
        />
      </label>
      <p role="status" className={styles.result}>
        {automaticFeedback &&
          (automaticFeedback.correct
            ? "🥳 Genau richtig!"
            : "🐸 Das stimmt leider noch nicht ganz.")}
      </p>
      <ExerciseComment comment={comment} start={startFeedback} />
    </section>
  )
}
