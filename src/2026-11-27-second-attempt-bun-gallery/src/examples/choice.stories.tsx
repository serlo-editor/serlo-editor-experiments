import { useState } from "react"

import { MultipleChoice, SingleChoice } from "./choice"

const planetOptions = [
  { id: "earth", label: "Earth — one natural moon" },
  { id: "venus", label: "Venus — no natural moons" },
  { id: "mars", label: "Mars — two natural moons" },
]

export function SingleChoiceQuestion() {
  const [answer, setAnswer] = useState("")

  return (
    <section className="example-card">
      <p className="example-eyebrow">UI content · select one</p>
      <SingleChoice
        name="planet-question"
        prompt="Which planet has two natural moons?"
        options={planetOptions}
        value={answer}
        onChange={setAnswer}
      />
      <p className="example-feedback" aria-live="polite">
        {answer
          ? answer === "mars"
            ? "Correct — Phobos and Deimos orbit Mars."
            : "Not quite. Try another planet."
          : "Choose an answer to check your understanding."}
      </p>
    </section>
  )
}

export function MultipleChoiceQuestion() {
  const [answers, setAnswers] = useState<string[]>([])
  const correct = answers.length === 2 && answers.includes("venus") && answers.includes("mercury")

  return (
    <section className="example-card">
      <p className="example-eyebrow">UI content · select all that apply</p>
      <MultipleChoice
        prompt="Which planets have no natural moons?"
        hint="There are two correct answers."
        options={[
          { id: "venus", label: "Venus" },
          { id: "earth", label: "Earth" },
          { id: "mercury", label: "Mercury" },
          { id: "mars", label: "Mars" },
        ]}
        values={answers}
        onChange={setAnswers}
      />
      <p className="example-feedback" aria-live="polite">
        {answers.length === 0
          ? "Select the planets you think have no moons."
          : correct
            ? "Exactly — Mercury and Venus have no natural moons."
            : `${answers.length} selected. Keep exploring your choices.`}
      </p>
    </section>
  )
}
