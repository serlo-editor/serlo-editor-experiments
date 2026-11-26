import { useId, useState } from "react"

type Choice = { id: number; text: string; correct: boolean }

const initialChoices: Choice[] = [
  { id: 0, text: "Bearberries", correct: true },
  { id: 1, text: "Wolfberries", correct: false },
  { id: 2, text: "Catberries", correct: false },
]

export function MultipleChoice({
  mode,
  initialSelection,
  selection = "multiple",
}: {
  mode: "edit" | "answer" | "feedback"
  initialSelection?: readonly string[]
  selection?: "multiple" | "single"
}) {
  const radioName = useId()
  const [question, setQuestion] = useState("Wie heißt die Blaubeere noch?")
  const [choices, setChoices] = useState(() => initialChoices.map((choice) => ({ ...choice })))
  const [selected, setSelected] = useState<number[]>(() =>
    initialChoices
      .filter((choice) =>
        initialSelection
          ? initialSelection.includes(choice.text)
          : mode === "feedback" && choice.correct,
      )
      .map((choice) => choice.id),
  )
  const [submitted, setSubmitted] = useState(mode === "feedback")

  function toggle(id: number) {
    setSelected((previous) =>
      selection === "single"
        ? [id]
        : previous.includes(id)
          ? previous.filter((value) => value !== id)
          : [...previous, id],
    )
  }

  function updateChoice(id: number, change: Partial<Pick<Choice, "text" | "correct">>) {
    setChoices((previous) =>
      previous.map((choice) => (choice.id === id ? { ...choice, ...change } : choice)),
    )
  }

  const kind = selection === "single" ? "Single Choice" : "Multiple Choice"
  const exercise = (
    <section className="exercise-card" aria-label={kind}>
      <span className="exercise-kind">
        {kind} <span aria-hidden="true">ⓘ</span>
      </span>
      <h3>{question || "[Schreibe links eine Aufgabenstellung]"}</h3>
      <div className="exercise-options">
        {choices.map((choice) => (
          <label className="exercise-option" key={choice.id}>
            <span>{choice.text}</span>
            <input
              type={selection === "single" ? "radio" : "checkbox"}
              name={selection === "single" ? radioName : undefined}
              checked={selected.includes(choice.id)}
              disabled={submitted}
              onChange={() => toggle(choice.id)}
            />
          </label>
        ))}
      </div>
      {mode === "answer" && !submitted && selected.length > 0 && (
        <button className="exercise-submit" onClick={() => setSubmitted(true)}>
          Antwort prüfen
        </button>
      )}
      {submitted && (
        <p role="status">
          {selected.length === choices.filter((choice) => choice.correct).length &&
          choices.every((choice) => choice.correct === selected.includes(choice.id))
            ? "Correct!"
            : "Try again."}
        </p>
      )}
    </section>
  )

  if (mode !== "edit") return exercise

  return (
    <div className="exercise-split">
      <section className="exercise-editor" aria-label="Aufgabe bearbeiten">
        <p className="exercise-editor-name">
          {kind} <span aria-hidden="true">ⓘ</span>
        </p>
        <label className="exercise-field">
          Aufgabenstellung
          <textarea
            rows={3}
            placeholder="z.B. eine Frage"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        <div className="exercise-field">
          <span>Antworten</span>
          {choices.map((choice, index) => (
            <div className="exercise-edit-choice" key={choice.id}>
              <input
                aria-label={`Antwort ${index + 1}`}
                value={choice.text}
                onChange={(event) => updateChoice(choice.id, { text: event.target.value })}
              />
              <button
                type="button"
                aria-label={`Antwort ${index + 1} entfernen`}
                onClick={() =>
                  setChoices((previous) => previous.filter((item) => item.id !== choice.id))
                }
              >
                ×
              </button>
              <button
                type="button"
                className="exercise-correct"
                aria-pressed={choice.correct}
                onClick={() => {
                  if (selection === "single") {
                    setChoices((previous) =>
                      previous.map((item) => ({ ...item, correct: item.id === choice.id })),
                    )
                  } else updateChoice(choice.id, { correct: !choice.correct })
                }}
              >
                {choice.correct ? "● Richtig" : "○ Falsch"}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="exercise-add"
            onClick={() =>
              setChoices((previous) => [
                ...previous,
                {
                  id: Math.max(-1, ...previous.map((choice) => choice.id)) + 1,
                  text: "",
                  correct: false,
                },
              ])
            }
          >
            <span aria-hidden="true">＋</span> Neue Antwort hinzufügen
          </button>
        </div>
      </section>
      <section className="exercise-preview-pane" aria-label="Vorschau">
        <h2>Vorschau</h2>
        <div className="exercise-phone">{exercise}</div>
      </section>
    </div>
  )
}
