import { useEditor } from "@editor/editor"
import { createRichTextEditor, richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { hasContent } from "@editor/rich-text/has-content"
import {
  array,
  boolean,
  object,
  richText,
  string,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { Circle, CircleCheck, Plus, Square, SquareCheck, Trash2 } from "lucide-react"
import { ProseKit } from "prosekit/react"
import { useId, useLayoutEffect, useRef, useState } from "react"

import { idSchema } from "../../common/definitions.ts"
import { AnswerFeedback } from "../answer-feedback/AnswerFeedback.tsx"
import { DeletionToast } from "../deletion-toast/DeletionToast.tsx"
import { ExerciseBadge } from "../exercise-badge/ExerciseBadge.tsx"
import { proseRichTextDefinition } from "../rich-text-field/definition.ts"
import { EditableText, RichTextField } from "../rich-text-field/RichTextField.tsx"
import { InlineTools } from "../rich-text-field/Toolbar.tsx"

import styles from "./Choice.module.css"

const optionTextDefinition = richTextDefinition.inline({ marks: { code: true }, math: true })
const optionTextSchema = createRichTextEditor({ definition: optionTextDefinition }).schema
const optionFields = {
  id: idSchema,
  text: richText({ definition: optionTextDefinition }),
  correct: boolean(),
}
const optionSchema = object(optionFields)
const singleOptionSchema = object({ ...optionFields, feedback: string() })
export const choiceFields = {
  task: richText({ definition: proseRichTextDefinition }),
  options: array(optionSchema),
}
export const singleChoiceFields = { ...choiceFields, options: array(singleOptionSchema) }

type Task = StoredValueOf<typeof choiceFields.task>
type SingleOption = SnapshotOf<typeof singleOptionSchema>
type StoredOption = StoredValueOf<typeof optionSchema>

export function ChoiceLearner({
  single = false,
  task,
  options,
  selected,
  automaticFeedback,
  onSelect,
}: {
  single?: boolean
  task: Task
  options: readonly Pick<StoredOption, "id" | "text">[]
  selected: readonly string[]
  automaticFeedback?:
    | { correct: boolean; incorrectSelections: ReadonlySet<string>; feedback?: string | undefined }
    | undefined
  onSelect?: ((id: string, checked: boolean) => void) | undefined
}) {
  const title = useId()
  return (
    <section className={styles.learner} aria-labelledby={title}>
      <ExerciseBadge
        id={title}
        label={single ? "Single Choice" : "Multiple Choice"}
        help={single ? "Wähle die passende Antwort aus." : "Wähle alle passenden Antworten aus."}
      />
      {hasContent(task.getEditor().state.doc) && (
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
              <div className={styles.cardText}>
                <RichTextField value={text} mode="view" />
                {result && <small className={styles.visuallyHidden}>{result}</small>}
              </div>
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
          (automaticFeedback.feedback ??
            (automaticFeedback.correct
              ? "🥳 Genau richtig!"
              : "🐸 Das stimmt leider noch nicht ganz."))}
      </p>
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
  options:
    | StoredValueOf<typeof choiceFields.options>
    | StoredValueOf<typeof singleChoiceFields.options>
}) {
  const editor = useEditor()
  const title = useId()
  const taskLabel = useId()
  const nextFocus = useRef<string | null>(null)
  const inputs = useRef(new Map<string, HTMLElement>())
  const addButton = useRef<HTMLButtonElement>(null)
  const [insertedId, setInsertedId] = useState<string>()
  const [removed, setRemoved] = useState<{ index: number; option: SingleOption }>()

  useLayoutEffect(() => {
    if (nextFocus.current === null) return
    const target = inputs.current.get(nextFocus.current) ?? addButton.current
    target?.focus()
    nextFocus.current = null
  })

  /** Multiple choice does not store the feedback. */
  function insert(index: number, option: SingleOption = singleOptionSchema.defaultValue()) {
    setInsertedId(option.id)
    options.insert(index, option)
  }

  function remove(index: number) {
    const rows = options.children()
    const option = rows[index]
    if (!option) return
    nextFocus.current = (rows[index + 1] ?? rows[index - 1])?.id ?? ""
    setRemoved({ index, option: { feedback: "", ...option.snapshot() } })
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
          {options.children().map((option, index) => {
            const { id } = option
            const correct = option.correct.get()
            const CorrectIcon = single
              ? correct
                ? CircleCheck
                : Circle
              : correct
                ? SquareCheck
                : Square
            return (
              <li className={styles.row} key={id}>
                <div className={styles.answerField}>
                  <ProseKit editor={option.text.getEditor()}>
                    <EditableText
                      ref={(text) => {
                        if (text) inputs.current.set(id, text)
                        else inputs.current.delete(id)
                      }}
                      label={`Antwort ${index + 1}`}
                      singleLine
                      autoFocus={id === insertedId}
                      className={styles.answerText}
                      onKeyDownCapture={(event) => {
                        // formulas handle their own keys
                        if (event.target !== event.currentTarget) return
                        if (event.nativeEvent.isComposing || event.repeat) return
                        const { doc } = option.text.getEditor().state
                        if (event.key === "Enter" && hasContent(doc)) insert(index + 1)
                        else if (event.key === "Backspace" && !doc.firstChild?.childCount)
                          remove(index)
                        else return
                        event.preventDefault()
                        event.stopPropagation()
                      }}
                    />
                    <InlineTools />
                  </ProseKit>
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
                      <CorrectIcon aria-hidden="true" />
                      {correct ? "Richtig" : "Falsch"}
                    </label>
                  </div>
                </div>
                {hasFeedback(option) && <AnswerFeedback value={option.feedback} />}
                <button
                  type="button"
                  aria-label={`Antwort ${index + 1} löschen`}
                  onClick={() => remove(index)}
                >
                  <Trash2 aria-hidden="true" size={16} />
                </button>
              </li>
            )
          })}
        </ul>
        <div className={styles.actions}>
          <button type="button" ref={addButton} onClick={() => insert(options.length)}>
            <Plus aria-hidden="true" size={20} /> Neue Antwort hinzufügen
          </button>
        </div>
      </fieldset>
      {removed && (
        <DeletionToast
          deleted={removed}
          onDismiss={setRemoved}
          onUndo={() => {
            const option = removed.option
            const keepCurrent = single && options.children().some(({ correct }) => correct.get())
            insert(
              Math.min(removed.index, options.length),
              keepCurrent ? { ...option, correct: false } : option,
            )
            setRemoved(undefined)
          }}
        />
      )}
    </section>
  )
}

function hasFeedback(
  option: StoredOption | StoredValueOf<typeof singleOptionSchema>,
): option is StoredValueOf<typeof singleOptionSchema> {
  return "feedback" in option
}

export function isVisible(option: { text: RichTextJSON }) {
  return hasContent(optionTextSchema.nodeFromJSON(option.text))
}
