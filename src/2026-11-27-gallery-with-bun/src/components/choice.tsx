import { useId } from "react"

export function Choice({
  kind,
  prompt,
  options,
}: {
  kind: "single" | "multiple"
  prompt?: string
  options: string[]
}) {
  const id = useId()
  return (
    <fieldset className="exercise">
      <legend className="type-badge">
        {kind === "single" ? "Single Choice" : "Multiple Choice"}
      </legend>
      {prompt && <p className="exercise-prompt">{prompt}</p>}
      <div className="answers">
        {options.map((option, index) => (
          <label className="answer" key={`${option}-${index}`}>
            <span>{option}</span>
            <input type={kind === "single" ? "radio" : "checkbox"} name={id} value={option} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
