import { useId, useState } from "react"

export function TextNote({
  initialText = "",
  readOnly = false,
}: {
  initialText?: string
  readOnly?: boolean
}) {
  const [text, setText] = useState(initialText)
  const id = useId()

  return (
    <section className="exercise-card text-note">
      <span className="exercise-kind">
        Freitext <span aria-hidden="true">ⓘ</span>
      </span>
      <label htmlFor={id}>Wie war dein Tag heute?</label>
      <textarea
        id={id}
        rows={5}
        placeholder="Deine Antwort"
        value={text}
        readOnly={readOnly}
        onChange={(event) => setText(event.target.value)}
      />
    </section>
  )
}
