import { useId, useState } from "react"

export function TextAnswer({ initialAnswer = "" }: { initialAnswer?: string }) {
  const [answer, setAnswer] = useState(initialAnswer)
  const id = useId()

  return (
    <section className="exercise-card text-answer">
      <span className="exercise-kind">
        Text-Antwort <span aria-hidden="true">ⓘ</span>
      </span>
      <h3>Wie heißt die Blaubeere noch?</h3>
      <label className="sr-only" htmlFor={id}>
        Deine Antwort
      </label>
      <input
        id={id}
        type="text"
        placeholder="Deine Antwort"
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
      />
    </section>
  )
}
