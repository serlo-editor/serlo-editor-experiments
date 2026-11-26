import { useState } from "react"

const options = ["2", "4", "7"]

export function MultipleChoice({
  mode,
  initialSelection,
}: {
  mode: "edit" | "answer" | "feedback"
  initialSelection?: readonly string[]
}) {
  const [question, setQuestion] = useState("Which numbers are prime?")
  const [selected, setSelected] = useState<string[]>(() =>
    initialSelection ? [...initialSelection] : mode === "feedback" ? ["2", "7"] : [],
  )
  const [submitted, setSubmitted] = useState(mode === "feedback")

  return (
    <section className="multiple-choice">
      {mode === "edit" ? (
        <label>
          Question
          <input value={question} onChange={(event) => setQuestion(event.target.value)} />
        </label>
      ) : (
        <h3>{question}</h3>
      )}
      {options.map((option) => (
        <label key={option}>
          <input
            type="checkbox"
            checked={selected.includes(option)}
            disabled={submitted}
            onChange={() =>
              setSelected((previous) =>
                previous.includes(option)
                  ? previous.filter((value) => value !== option)
                  : [...previous, option],
              )
            }
          />
          {option}
        </label>
      ))}
      {mode === "answer" && !submitted && (
        <button onClick={() => setSubmitted(true)}>Submit</button>
      )}
      {submitted && (
        <p role="status">
          {selected.length === 2 && selected.includes("2") && selected.includes("7")
            ? "Correct!"
            : "Try again."}
        </p>
      )}
    </section>
  )
}
