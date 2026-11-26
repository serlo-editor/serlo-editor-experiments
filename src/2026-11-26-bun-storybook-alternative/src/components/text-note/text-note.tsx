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
    <section className="text-note">
      <label htmlFor={id}>Note</label>
      <textarea
        id={id}
        rows={5}
        value={text}
        readOnly={readOnly}
        onChange={(event) => setText(event.target.value)}
      />
      <p>{text.length} characters</p>
      <h3>Preview</h3>
      <p className="text-note-preview">{text || "Nothing written yet."}</p>
    </section>
  )
}
