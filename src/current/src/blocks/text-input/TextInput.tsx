import { EditorMode } from "@editor/editor"
import { hasContent } from "@editor/rich-text/has-content"
import { array, exercise, richText, string, type StoredValueOf } from "@editor/schema"
import { isSameValue } from "@editor/utils"
import { getExpressionEvaluator } from "@editor/utils/math-expression"
import { Plus, Trash2 } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState } from "react"

import { DeletionToast } from "../shared-components/deletion-toast/DeletionToast.tsx"
import {
  ExerciseReview,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

import styles from "./TextInput.module.css"

const taskSchema = richText({ definition: proseRichTextDefinition })
const answersSchema = array(string())
const comparisons = {
  number: "Zahl (gleichwertig, z. B. 1 = 1,0 = 2/2)",
  expression: "Mathematischer Ausdruck (gleichwertig, z. B. 2 = sqrt(4))",
  text: "Text (genau)",
}
type Comparison = keyof typeof comparisons
/** The equivalent modes only affect answers they can calculate, others are compared as text. */
const comparisonSchema = string("number" satisfies Comparison)

/** Whether to offer the comparisons, decided without loading mathjs. */
const mayBeMath = /\d|\bpi\b/i

export function normalizeTextAnswer(value: string): string {
  return value.trim().replace(/\s+/gu, " ").toLowerCase()
}

function evaluateTextAnswer(
  value: string,
  accepted: readonly string[],
  isEquivalent: (a: string, b: string) => boolean,
): boolean {
  const normalized = normalizeTextAnswer(value)
  return (
    normalized !== "" &&
    accepted.some(
      (answer) => normalizeTextAnswer(answer) === normalized || isEquivalent(answer, value),
    )
  )
}

export const TextInput = exercise({
  unit: {
    type: "text-input",
    fields: { task: taskSchema, answers: answersSchema, comparison: comparisonSchema },
  },
  answer: { fields: { value: string() } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ answers }, { value }) =>
    normalizeTextAnswer(value) !== "" &&
    answers.some((answer) => normalizeTextAnswer(answer) !== ""),
  prepareEvaluation({ answers, comparison }, { value }) {
    let isEquivalent: (a: string, b: string) => boolean = isSameValue
    if (comparison === "text") isEquivalent = () => false
    if (comparison === "expression") {
      const evaluate = getExpressionEvaluator()
      if (!evaluate) return
      isEquivalent = (a, b) => isSameValue(a, b, evaluate)
    }
    return () => ({ correct: evaluateTextAnswer(value, answers, isEquivalent) })
  },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <Authoring task={unit.task} answers={unit.answers} comparison={unit.comparison} />

    return (
      <ExerciseReview
        exerciseId={unit.id}
        comment={feedback?.comment}
        start={setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))}
      >
        <Learner
          task={unit.task}
          value={answer?.value ?? ""}
          automaticFeedback={automaticFeedback}
          onChange={setAnswer && ((value) => setAnswer({ value }))}
        />
      </ExerciseReview>
    )
  },
})

function Authoring({
  task,
  answers,
  comparison,
}: {
  task: StoredValueOf<typeof taskSchema>
  answers: StoredValueOf<typeof answersSchema>
  comparison: StoredValueOf<typeof comparisonSchema>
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
          Jede dieser Eingaben wird als richtig gewertet.
          <br />
          Groß- und Kleinschreibung und mehrfache Leerzeichen werden ignoriert.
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
        </div>
        {(comparison.get() !== comparisonSchema.defaultValue() ||
          answers.children().some((answer) => mayBeMath.test(answer.get()))) && (
          <label className={styles.comparison}>
            Antworten vergleichen als
            <select
              value={comparison.get()}
              onChange={(event) => comparison.set(event.currentTarget.value)}
            >
              {Object.entries(comparisons).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
      </fieldset>
      {removed && (
        <DeletionToast
          deleted={removed}
          onDismiss={setRemoved}
          onUndo={() => {
            insert(Math.min(removed.index, answers.length), removed.value)
            setRemoved(undefined)
          }}
        />
      )}
    </section>
  )
}

function Learner({
  task,
  value,
  automaticFeedback,
  onChange,
}: {
  task: StoredValueOf<typeof taskSchema>
  value: string
  automaticFeedback: { correct: boolean } | undefined
  onChange: ((value: string) => void) | undefined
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
      {hasContent(task.getEditor().state.doc) && (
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
    </section>
  )
}
