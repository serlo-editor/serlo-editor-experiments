import { EditorMode, useEditor } from "@editor/editor"
import {
  array,
  boolean,
  exercise,
  object,
  record,
  string,
  type StoredBlock,
  type StoredTaggedObject,
} from "@editor/schema"

import styles from "./Choice.module.css"

const fields = {
  question: string(),
  options: array(object({ id: string(), text: string(), correct: boolean() }), {
    defaultLength: 0,
  }),
}
const answerFields = { selected: record(boolean()) }
const feedbackFields = { result: string(), comment: string() }

type ChoiceType = "single-choice" | "multiple-choice"

function createChoice(type: ChoiceType, label: string) {
  return exercise({
    unit: { type, fields },
    answer: { fields: answerFields },
    feedback: { fields: feedbackFields },
    hasAnswer: (answer) => Object.values(answer.selected.snapshot()).some(Boolean),
    grade: (unit, answer) => {
      const selected = answer.selected.snapshot()
      const correct =
        unit.options
          .children()
          .every((option) => (selected[option.id.get()] ?? false) === option.correct.get()) &&
        unit.options.children().some((option) => option.correct.get())
      return { type, result: correct ? "correct" : "incorrect", comment: "" }
    },
    render: ({ unit, answer, feedback, mode }) => (
      <ChoiceView
        unit={unit}
        answer={answer}
        feedback={feedback}
        mode={mode}
        label={label}
        type={type}
      />
    ),
  })
}

export const SingleChoice = createChoice("single-choice", "Single Choice")
export const MultipleChoice = createChoice("multiple-choice", "Multiple Choice")

function ChoiceView({
  unit,
  answer,
  feedback,
  mode,
  label,
  type,
}: {
  unit: StoredBlock<ChoiceType, typeof fields>
  answer: StoredTaggedObject<ChoiceType, typeof answerFields> | undefined
  feedback: StoredTaggedObject<ChoiceType, typeof feedbackFields> | undefined
  mode: EditorMode
  label: string
  type: ChoiceType
}) {
  const editor = useEditor()
  const checked = editor.evaluations.snapshot()[unit.id] !== undefined
  const selected = answer?.selected.snapshot() ?? {}
  const editing = mode === EditorMode.EditingContent
  const answering = mode === EditorMode.Answering && !checked
  return (
    <section className={styles.exercise} aria-label={label} data-id={unit.id}>
      <span className={editing ? styles.authorBadge : styles.badge}>{label}</span>
      {editing ? (
        <>
          <label className={styles.fieldLabel} htmlFor={`${unit.id}-question`}>
            Aufgabenstellung
          </label>
          <input
            id={`${unit.id}-question`}
            className={styles.questionInput}
            value={unit.question.get()}
            onChange={(event) => unit.question.set(event.currentTarget.value)}
          />
          <div className={styles.fieldLabel}>Antworten</div>
          <ul className={styles.options}>
            {unit.options.map((option, index) => (
              <li key={option.id.get()} className={styles.authorRow}>
                <input
                  aria-label={`Antwort ${index + 1}`}
                  className={styles.optionInput}
                  value={option.text.get()}
                  onChange={(event) => option.text.set(event.currentTarget.value)}
                />
                <button
                  type="button"
                  aria-label={`Antwort ${index + 1} entfernen`}
                  onClick={() => unit.options.remove(index)}
                >
                  ×
                </button>
                <label className={styles.correctness}>
                  <input
                    type={type === "single-choice" ? "radio" : "checkbox"}
                    name={`${unit.id}-solution`}
                    checked={option.correct.get()}
                    onChange={(event) => {
                      if (type === "single-choice")
                        unit.options
                          .children()
                          .forEach((choice) =>
                            choice.correct.set(choice.id.get() === option.id.get()),
                          )
                      else option.correct.set(event.currentTarget.checked)
                    }}
                  />
                  {option.correct.get() ? "Richtig" : "Falsch"}
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.add}
            onClick={() =>
              unit.options.insert(unit.options.length, {
                id: crypto.randomUUID(),
                text: "",
                correct: false,
              })
            }
          >
            + Neue Antwort hinzufügen
          </button>
        </>
      ) : (
        <>
          {unit.question.get() && <p className={styles.prompt}>{unit.question.get()}</p>}
          <div className={styles.cards}>
            {unit.options.map((option) => {
              const id = option.id.get()
              if (!option.text.get()) return null
              return (
                <label key={id} className={styles.card}>
                  <span>{option.text.get()}</span>
                  <input
                    type={type === "single-choice" ? "radio" : "checkbox"}
                    name={`${unit.id}-answer`}
                    checked={selected[id] ?? false}
                    disabled={!answering}
                    onChange={(event) => {
                      if (!answering || !answer) return
                      if (type === "single-choice")
                        for (const key of Object.keys(selected)) answer.selected.set(key, false)
                      answer.selected.set(id, event.currentTarget.checked)
                    }}
                  />
                </label>
              )
            })}
          </div>
          {feedback?.result.get() && (
            <p
              role="status"
              className={feedback.result.get() === "correct" ? styles.correct : styles.incorrect}
            >
              {feedback.result.get() === "correct" ? "Correct" : "Incorrect"}
            </p>
          )}
          {mode !== EditorMode.Answering && feedback && (
            <label className={styles.fieldLabel}>
              Teacher feedback
              {mode === EditorMode.GivingFeedback ? (
                <textarea
                  value={feedback.comment.get()}
                  onChange={(event) => feedback.comment.set(event.currentTarget.value)}
                />
              ) : (
                <p>{feedback.comment.get()}</p>
              )}
            </label>
          )}
        </>
      )}
    </section>
  )
}
