import { useId } from "react"

import styles from "./choice.module.css"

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
    <fieldset className={styles.exercise} aria-describedby={prompt ? id : undefined}>
      <legend className={styles.typeBadge}>
        {kind === "single" ? "Single Choice" : "Multiple Choice"}
      </legend>
      {prompt && (
        <p className={styles.prompt} id={id}>
          {prompt}
        </p>
      )}
      <div className={styles.answers}>
        {options.map((option, index) => (
          <label className={styles.answer} key={`${option}-${index}`}>
            <span>{option}</span>
            <input type={kind === "single" ? "radio" : "checkbox"} name={id} value={option} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
