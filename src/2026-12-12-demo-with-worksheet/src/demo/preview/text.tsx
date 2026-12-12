import clsx from "clsx"
import { useContext, useState } from "react"

import { ExerciseBadge } from "../../editor/components/ExerciseBadge"
import type { FreeText, TextInput } from "../../editor/content"
import type { HandleOf } from "../../editor/schema/types"
import { CheckBar, normalizeAnswer, plainText, PreviewTask, useAnswerCheck } from "./shared"
import { WorksheetCheck } from "./worksheet"

export function TextInputPreview({ handle }: { handle: HandleOf<typeof TextInput> }) {
  const [value, setValue] = useState("")
  const { status, isChecked, check, reset } = useAnswerCheck()
  const canCheck = value.trim().length > 0

  function checkAnswer() {
    const input = normalizeAnswer(value)
    const isCorrect = handle
      .field("answers")
      .map(plainText)
      .some((answer) => answer.trim() && normalizeAnswer(answer) === input)
    check(isCorrect)
  }

  return (
    <section className="exercise">
      <ExerciseBadge label="Texteingabe" help="Tippe deine Antwort in das Feld." />
      <PreviewTask handle={handle.field("task")} />
      <input
        type="text"
        className={clsx("preview-input", isChecked && `is-${status}`)}
        aria-label="Deine Antwort"
        placeholder="Tippe deine Antwort"
        autoComplete="off"
        readOnly={isChecked}
        value={value}
        onChange={(event) => {
          setValue(event.currentTarget.value)
          reset()
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && canCheck && !isChecked) checkAnswer()
        }}
      />
      <CheckBar
        status={status}
        canCheck={canCheck}
        onCheck={checkAnswer}
        onRetry={() => {
          setValue("")
          reset()
        }}
      />
    </section>
  )
}

export function FreeTextPreview({ handle }: { handle: HandleOf<typeof FreeText> }) {
  const [value, setValue] = useState("")
  const [submitted, setSubmitted] = useState(false)
  const worksheet = useContext(WorksheetCheck)
  const checked = worksheet ? worksheet.review && submitted : submitted
  const length = value.trim().length
  const missing = Math.max(0, handle.field("minLength").get() - length)

  return (
    <section className="exercise">
      <ExerciseBadge label="Freitext" help="Schreibe deine Antwort in das Feld." />
      <PreviewTask handle={handle.field("task")} />
      <textarea
        className="preview-input preview-input--multiline"
        aria-label="Deine Antwort"
        placeholder="Schreibe deine Antwort"
        readOnly={checked}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      <p className="preview-counter" aria-live="polite">
        {missing > 0 ? `Noch ${missing} Zeichen` : `${length} Zeichen`}
      </p>
      <CheckBar
        status={checked ? "submitted" : "unchecked"}
        canCheck={length > 0 && missing === 0}
        checkLabel="Abschicken"
        onCheck={() => setSubmitted(true)}
      />
    </section>
  )
}
