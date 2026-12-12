import { EditorMode } from "@editor/editor"
import { cell, exercise, string } from "@editor/schema"

import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { ExerciseBadge, Task } from "./shared.tsx"

import styles from "./Exercises.module.css"

export const OpenResponse = exercise({
  unit: {
    type: "open-response",
    fields: {
      task: RichTextBlock.fields.content,
      minLength: cell(
        "minimum length",
        (value): value is number =>
          typeof value === "number" && Number.isSafeInteger(value) && value >= 0,
        0,
      ),
    },
  },
  answer: { fields: { text: string() } },
  feedback: { fields: {} },
  hasAnswer(unit, { text }) {
    return text.trim().length >= Math.max(1, unit.minLength.get())
  },
  render({ unit, mode, answer, onAnswer, disabled }) {
    const editing = mode === EditorMode.EditingContent
    const text = answer?.text ?? ""
    const missing = unit.minLength.get() - text.trim().length
    return (
      <>
        <ExerciseBadge
          label="Freitext"
          editing={editing}
          help={editing ? "Lernende schreiben eine freie Antwort." : "Antworte in eigenen Worten."}
        />
        <Task task={unit.task} mode={mode} />
        {editing ? (
          <label className={styles.minimum}>
            Mindestlänge der Antwort (0 = keine Mindestlänge)
            <input
              type="number"
              min="0"
              value={unit.minLength.get()}
              onChange={(event) => {
                const count = event.currentTarget.valueAsNumber
                unit.minLength.set(Number.isSafeInteger(count) && count > 0 ? count : 0)
              }}
            />
          </label>
        ) : (
          mode !== EditorMode.ReadOnly && (
            <div>
              <textarea
                className={styles.response}
                aria-label="Deine Antwort"
                value={text}
                readOnly={disabled}
                onChange={(event) => onAnswer({ text: event.currentTarget.value })}
              />
              <div className={styles.count}>
                {missing > 0 ? `Noch ${missing} Zeichen` : `${text.length} Zeichen`}
              </div>
            </div>
          )
        )}
      </>
    )
  },
})
