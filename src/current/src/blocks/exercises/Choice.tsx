import { EditorMode, useEditor } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import {
  array,
  boolean,
  exercise,
  object,
  richText,
  string,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { Check, Plus, Trash2, Undo2, X } from "lucide-react"
import { useId, useState } from "react"

import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { ExerciseBadge, Task } from "./shared.tsx"

import styles from "./Exercises.module.css"

const optionSchema = object({
  id: { ...string(), defaultValue: () => crypto.randomUUID() },
  text: richText({
    definition: richTextDefinition.inline({ marks: { bold: true, italic: true } }),
  }),
  isCorrect: boolean(),
})
const optionsSchema = array(optionSchema, { defaultLength: 2 })

export const SingleChoice = choice("single-choice")
export const MultipleChoice = choice("multiple-choice")

function choice<const Type extends "single-choice" | "multiple-choice">(type: Type) {
  const single = type === "single-choice"
  const label = single ? "Single Choice" : "Multiple Choice"
  return exercise({
    unit: { type, fields: { task: RichTextBlock.fields.content, options: optionsSchema } },
    answer: { fields: { selected: array(string(), { defaultLength: 0 }) } },
    feedback: {
      fields: {
        results: array(object({ id: string(), correct: boolean() }), { defaultLength: 0 }),
      },
    },
    hasAnswer(unit, { selected }) {
      const ids = new Set(visibleOptions(unit.options).map((option) => option.id.get()))
      return (
        selected.length > 0 &&
        (!single || selected.length === 1) &&
        new Set(selected).size === selected.length &&
        selected.every((id) => ids.has(id))
      )
    },
    grade(unit, { selected }) {
      const expected = visibleOptions(unit.options)
        .filter((option) => option.isCorrect.get())
        .map((option) => option.id.get())
      const results = selected.map((id) => ({ id, correct: expected.includes(id) }))
      return {
        correct: expected.length === selected.length && results.every((result) => result.correct),
        details: { results },
      }
    },
    render: function Choice({ unit, mode, answer, feedback, disabled, onAnswer }) {
      const name = useId()
      const editing = mode === EditorMode.EditingContent
      const selected = answer?.selected ?? []
      const help = single
        ? editing
          ? "Genau eine Antwort ist richtig."
          : "Wähle die passende Antwort aus."
        : editing
          ? "Mehrere Antworten können richtig sein."
          : "Wähle alle passenden Antworten aus."
      return (
        <>
          <ExerciseBadge label={label} help={help} editing={editing} />
          <Task task={unit.task} mode={mode} />
          {editing ? (
            <OptionEditor options={unit.options} single={single} />
          ) : (
            <div className={styles.list} role="group" aria-label="Antworten">
              {visibleOptions(unit.options).map((option) => {
                const id = option.id.get()
                const correct = feedback?.results.find((result) => result.id === id)?.correct
                return (
                  <label key={id} className={styles.card} data-correct={correct}>
                    <RichTextField value={option.text} mode="view" />
                    {correct !== undefined &&
                      (correct ? <Check aria-label="Richtig" /> : <X aria-label="Falsch" />)}
                    {mode !== EditorMode.ReadOnly && (
                      <input
                        type={single ? "radio" : "checkbox"}
                        name={name}
                        checked={selected.includes(id)}
                        disabled={disabled}
                        onChange={(event) => {
                          onAnswer({
                            selected: single
                              ? [id]
                              : event.currentTarget.checked
                                ? [...selected, id]
                                : selected.filter((item) => item !== id),
                          })
                        }}
                      />
                    )}
                  </label>
                )
              })}
            </div>
          )}
        </>
      )
    },
  })
}

function visibleOptions(options: StoredValueOf<typeof optionsSchema>) {
  return options.children().filter((option) => option.text.getEditor().state.doc.textContent.trim())
}

function OptionEditor({
  options,
  single,
}: {
  options: StoredValueOf<typeof optionsSchema>
  single: boolean
}) {
  const editor = useEditor()
  const name = useId()
  const [removed, setRemoved] = useState<{
    option: SnapshotOf<typeof optionSchema>
    index: number
  }>()

  function insert(index: number, option = optionSchema.defaultValue()) {
    editor.batch(() => {
      if (single && option.isCorrect)
        options.children().forEach((item) => item.isCorrect.set(false))
      options.insert(index, option)
    })
    focus(index)
  }
  function remove(index: number) {
    const option = options.children()[index]
    if (!option) return
    setRemoved({ option: option.snapshot(), index })
    options.remove(index)
    focus(Math.max(0, index - 1))
  }
  function focus(index: number) {
    requestAnimationFrame(() => options.children()[index]?.text.getEditor().focus())
  }

  return (
    <div>
      <h3 className={styles.title}>Antworten</h3>
      <div className={styles.list}>
        {options.map((option, index) => {
          const correct = option.isCorrect.get()
          return (
            <div className={styles.row} key={option.id.get()}>
              <div
                className={styles.input}
                onKeyDownCapture={(event) => {
                  if (event.nativeEvent.isComposing || event.target instanceof HTMLButtonElement)
                    return
                  const text = option.text.getEditor().state.doc.textContent
                  if (event.key === "Enter") {
                    event.preventDefault()
                    if (text.trim()) insert(index + 1)
                  } else if (event.key === "Backspace" && !text) {
                    event.preventDefault()
                    remove(index)
                  }
                }}
              >
                <RichTextField
                  mode="edit"
                  inline
                  label={`Antwort ${index + 1}`}
                  value={option.text}
                />
                <button
                  type="button"
                  className={styles.tool}
                  aria-label={`Antwort ${index + 1} löschen`}
                  onClick={() => remove(index)}
                >
                  <Trash2 size={18} aria-hidden />
                </button>
              </div>
              <label className={styles.solution}>
                <input
                  type={single ? "radio" : "checkbox"}
                  name={name}
                  aria-label={`Antwort ${index + 1} als richtig markieren`}
                  checked={correct}
                  onChange={(event) => {
                    if (single)
                      editor.batch(() =>
                        options
                          .children()
                          .forEach((item, other) => item.isCorrect.set(other === index)),
                      )
                    else option.isCorrect.set(event.currentTarget.checked)
                  }}
                />
                {correct ? "Richtig" : "Falsch"}
              </label>
            </div>
          )
        })}
      </div>
      <button className={styles.tool} type="button" onClick={() => insert(options.length)}>
        <Plus size={20} aria-hidden />
        Neue Antwort hinzufügen
      </button>
      {removed && (
        <button
          className={styles.tool}
          type="button"
          onClick={() => {
            insert(Math.min(removed.index, options.length), removed.option)
            setRemoved(undefined)
          }}
        >
          <Undo2 size={18} aria-hidden />
          Löschen rückgängig
        </button>
      )}
    </div>
  )
}
