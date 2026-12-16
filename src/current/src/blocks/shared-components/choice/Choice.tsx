import { useEditor } from "@editor/editor"
import { array, boolean, object, richText, string, type StoredValueOf } from "@editor/schema"
import { Circle, CircleCheck, Plus, Square, SquareCheck, Trash2 } from "lucide-react"
import { useId, useLayoutEffect, useRef, useState } from "react"

import { ExerciseBadge } from "../exercise-badge/ExerciseBadge.tsx"
import { ExerciseComment, exerciseComment } from "../exercise-comment/ExerciseComment.tsx"
import { proseRichTextDefinition } from "../rich-text-field/definition.ts"
import { RichTextField } from "../rich-text-field/RichTextField.tsx"

import styles from "./Choice.module.css"

const optionSchema = object({
  id: string(() => crypto.randomUUID()),
  text: string(),
  correct: boolean(),
})
export const choiceFields = {
  task: richText({ definition: proseRichTextDefinition }),
  options: array(optionSchema),
}
export const choiceComment = exerciseComment

type Task = StoredValueOf<typeof choiceFields.task>
type Option = ReturnType<typeof optionSchema.defaultValue>
type Comment = StoredValueOf<typeof choiceComment>

export function ChoiceLearner({
  single = false,
  task,
  options,
  selected,
  automaticFeedback,
  onSelect,
  comment,
  startFeedback,
}: {
  single?: boolean
  task: Task
  options: readonly Pick<Option, "id" | "text">[]
  selected: readonly string[]
  automaticFeedback?: { correct: boolean; incorrectSelections: ReadonlySet<string> } | undefined
  onSelect?: ((id: string, checked: boolean) => void) | undefined
  comment: Comment | undefined
  startFeedback?: (() => void) | undefined
}) {
  const title = useId()
  return (
    <section className={styles.learner} aria-labelledby={title}>
      <ExerciseBadge
        id={title}
        label={single ? "Single Choice" : "Multiple Choice"}
        help={single ? "Wähle die passende Antwort aus." : "Wähle alle passenden Antworten aus."}
      />
      {task.getEditor().state.doc.textContent.trim() && (
        <div className={styles.prompt}>
          <RichTextField value={task} mode="view" />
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
                type={single ? "radio" : "checkbox"}
                name={single ? title : undefined}
                value={single ? id : undefined}
                checked={checked}
                disabled={!onSelect}
                onChange={(event) => onSelect?.(id, event.currentTarget.checked)}
              />
            </label>
          )
        })}
      </fieldset>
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

export function ChoiceAuthoring({
  single = false,
  task,
  options,
}: {
  single?: boolean
  task: Task
  options: StoredValueOf<typeof choiceFields.options>
}) {
  const editor = useEditor()
  const title = useId()
  const taskLabel = useId()
  const nextFocus = useRef<string | null>(null)
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const addButton = useRef<HTMLButtonElement>(null)
  const [removed, setRemoved] = useState<{ index: number; option: Option }>()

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

  function markCorrect(index: number) {
    editor.batch(() => {
      for (const [otherIndex, option] of options.children().entries()) {
        const correct = otherIndex === index
        if (option.correct.get() !== correct) option.correct.set(correct)
      }
    })
  }

  return (
    <section className={styles.author} aria-labelledby={title}>
      <ExerciseBadge
        id={title}
        authoring
        label={single ? "Single Choice" : "Multiple Choice"}
        help={single ? "Genau eine Antwort ist richtig." : "Mehrere Antworten können richtig sein."}
      />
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
                      className={styles.visuallyHidden}
                      type={single ? "radio" : "checkbox"}
                      name={single ? title : undefined}
                      aria-label={`Antwort ${index + 1}: ${correct ? "Richtig" : "Falsch"}`}
                      checked={correct}
                      onChange={(event) => {
                        if (single) markCorrect(index)
                        else option.correct.set(event.currentTarget.checked)
                      }}
                    />
                    {single ? (
                      correct ? (
                        <CircleCheck aria-hidden="true" />
                      ) : (
                        <Circle aria-hidden="true" />
                      )
                    ) : correct ? (
                      <SquareCheck aria-hidden="true" />
                    ) : (
                      <Square aria-hidden="true" />
                    )}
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
                const option = removed.option
                const keepCurrent =
                  single && options.children().some(({ correct }) => correct.get())
                insert(
                  Math.min(removed.index, options.length),
                  keepCurrent ? { ...option, correct: false } : option,
                )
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

export function isVisible(option: { text: string }) {
  return option.text.trim() !== ""
}
