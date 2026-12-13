import { EditorMode } from "@editor/editor"
import {
  array,
  boolean,
  exercise,
  object,
  richText,
  string,
  type StoredValueOf,
} from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState } from "react"

import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"

import styles from "./MultipleChoice.module.css"

const optionSchema = object({
  id: string(() => crypto.randomUUID()),
  text: string(),
  correct: boolean(),
})
const fields = {
  task: richText({ definition: proseRichTextDefinition }),
  options: array(optionSchema),
}

const commentSchema = richText({ definition: proseRichTextDefinition })

export const MultipleChoice = exercise({
  unit: { type: "multiple-choice", fields },
  answer: { fields: { selected: array(string(), { defaultLength: 0 }) } },
  feedback: { fields: { comment: commentSchema } },
  hasAnswer: ({ options }, { selected }) =>
    options.some((option) => isVisible(option) && selected.includes(option.id)),
  prepareEvaluation:
    ({ options }, { selected }) =>
    () => {
      const selection = new Set(selected)
      const visible = options.filter(isVisible)
      return {
        correct: visible.every((option) => option.correct === selection.has(option.id)),
        incorrectSelections: new Set(
          visible
            .filter((option) => !option.correct && selection.has(option.id))
            .map(({ id }) => id),
        ),
      }
    },
  render: function MultipleChoiceView({
    mode,
    unit,
    answer,
    feedback,
    automaticFeedback,
    setAnswer,
    setFeedback,
  }) {
    const title = useId()
    if (mode === EditorMode.EditingContent)
      return <Authoring task={unit.task} options={unit.options} />

    const options = unit.options.snapshot().filter(isVisible)
    const selected = options.filter(({ id }) => answer?.selected.includes(id)).map(({ id }) => id)

    return (
      <section className={styles.learner} aria-labelledby={title}>
        <p id={title} className={styles.pill}>
          Multiple Choice
        </p>
        <p className={styles.hint}>Wähle alle passenden Antworten aus.</p>
        {unit.task.getEditor().state.doc.textContent.trim() && (
          <div className={styles.prompt}>
            <RichTextField value={unit.task} mode="view" />
          </div>
        )}
        <fieldset className={styles.choices}>
          <legend className={styles.visuallyHidden}>Antworten</legend>
          {options.map(({ id, text }) => {
            const checked = selected.includes(id)
            const result =
              automaticFeedback && checked
                ? automaticFeedback.incorrectSelections.has(id)
                  ? "Falsch"
                  : "Richtig"
                : undefined
            return (
              <label key={id} className={styles.card} data-result={result}>
                <span>
                  {text}
                  {result && <small className={styles.optionResult}>{result}</small>}
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!setAnswer}
                  onChange={(event) =>
                    setAnswer?.({
                      selected: event.currentTarget.checked
                        ? [...selected, id]
                        : selected.filter((selectedId) => selectedId !== id),
                    })
                  }
                />
              </label>
            )
          })}
        </fieldset>
        <p role="status" className={styles.result}>
          {automaticFeedback &&
            (automaticFeedback.correct
              ? "Genau richtig!"
              : "Deine Auswahl ist noch nicht ganz richtig.")}
        </p>
        {setFeedback ? (
          <TeacherFeedback
            comment={feedback?.comment}
            start={() => setFeedback({ comment: commentSchema.defaultValue() })}
          />
        ) : feedback?.comment.getEditor().state.doc.textContent.trim() ? (
          <div className={styles.comment}>
            <strong>Rückmeldung</strong>
            <RichTextField value={feedback.comment} mode="view" />
          </div>
        ) : null}
      </section>
    )
  },
})

function Authoring({
  task,
  options,
}: {
  task: StoredValueOf<typeof fields.task>
  options: StoredValueOf<typeof fields.options>
}) {
  const title = useId()
  const taskLabel = useId()
  const nextFocus = useRef<string | null>(null)
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const addButton = useRef<HTMLButtonElement>(null)
  const [removed, setRemoved] = useState<{
    index: number
    option: ReturnType<typeof optionSchema.defaultValue>
  }>()

  useLayoutEffect(() => {
    if (nextFocus.current === null) return
    const target = inputs.current.get(nextFocus.current) ?? addButton.current
    target?.focus()
    nextFocus.current = null
  })

  function insert(index: number, option = optionSchema.defaultValue()) {
    nextFocus.current = option.id
    options.insert(index, option)
  }

  function remove(index: number) {
    const rows = options.children()
    const option = rows[index]
    if (!option) return
    nextFocus.current = (rows[index + 1] ?? rows[index - 1])?.id.get() ?? ""
    setRemoved({ index, option: option.snapshot() })
    options.remove(index)
  }

  return (
    <section className={styles.author} aria-labelledby={title}>
      <p className={styles.type} id={title}>
        Multiple Choice
      </p>
      <p className={styles.hint}>Mehrere Antworten können richtig sein.</p>
      <div role="group" aria-labelledby={taskLabel}>
        <h3 className={styles.fieldLabel} id={taskLabel}>
          Aufgabenstellung
        </h3>
        <RichTextField value={task} mode="edit" />
      </div>
      <fieldset className={styles.answers}>
        <legend className={styles.fieldLabel}>Antworten</legend>
        <ul className={styles.rows}>
          {options.map((option, index) => {
            const id = option.id.get()
            const correct = option.correct.get()
            return (
              <li className={styles.row} key={id}>
                <div className={styles.answerField}>
                  <input
                    ref={(input) => {
                      if (input) inputs.current.set(id, input)
                      else inputs.current.delete(id)
                    }}
                    aria-label={`Antwort ${index + 1}`}
                    value={option.text.get()}
                    onChange={(event) => option.text.set(event.currentTarget.value)}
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
                    aria-label={`Antwort ${index + 1} löschen`}
                    onClick={() => remove(index)}
                  >
                    <Trash2 aria-hidden="true" size={18} />
                  </button>
                </div>
                <div className={styles.correctnessSlot}>
                  <label className={styles.correctness}>
                    <input
                      type="checkbox"
                      aria-label={`Antwort ${index + 1}: ${correct ? "Richtig" : "Falsch"}`}
                      checked={correct}
                      onChange={(event) => option.correct.set(event.currentTarget.checked)}
                    />
                    {correct ? "Richtig" : "Falsch"}
                  </label>
                </div>
              </li>
            )
          })}
        </ul>
        <div className={styles.actions}>
          <button type="button" ref={addButton} onClick={() => insert(options.length)}>
            <Plus aria-hidden="true" size={20} /> Neue Antwort hinzufügen
          </button>
          {removed && (
            <button
              type="button"
              onClick={() => {
                insert(Math.min(removed.index, options.length), removed.option)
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

function TeacherFeedback({
  comment,
  start,
}: {
  comment: StoredValueOf<typeof commentSchema> | undefined
  start: () => void
}) {
  const [started, setStarted] = useState(false)

  if (!comment) {
    return (
      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => {
            setStarted(true)
            start()
          }}
        >
          <Plus aria-hidden="true" size={20} /> Rückmeldung schreiben
        </button>
      </div>
    )
  }
  return (
    <div className={styles.comment}>
      <strong>Rückmeldung</strong>
      <RichTextField value={comment} mode="edit" label="Rückmeldung" autoFocus={started} />
    </div>
  )
}

function isVisible(option: { text: string }) {
  return option.text.trim() !== ""
}
