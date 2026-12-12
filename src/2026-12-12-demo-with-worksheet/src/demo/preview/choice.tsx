import clsx from "clsx"
import { useState } from "react"

import { ExerciseBadge } from "../../editor/components/ExerciseBadge"
import type { ChoiceHandle } from "../../editor/content"
import { CheckBar, plainText, PreviewRichText, PreviewTask, useAnswerCheck } from "./shared"

export function ChoicePreview({ handle }: { handle: ChoiceHandle }) {
  const single = handle.type === "single-choice"
  const task = handle.field("task")
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  // empty answers are still being written, learners never see them
  const options = handle
    .field("options")
    .map((option) => ({ text: option.field("text"), isCorrect: option.field("isCorrect") }))
    .filter(({ text }) => plainText(text).trim())
  const canCheck = selected.size > 0
  const isCorrect = options.every(
    ({ text, isCorrect }) => isCorrect.get() === selected.has(text.id),
  )
  const { status, isChecked, check, reset } = useAnswerCheck(canCheck, isCorrect)

  function toggle(id: string, checked: boolean) {
    setSelected((current) => {
      if (single) return new Set([id])
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
    reset()
  }

  return (
    <section className="exercise">
      {single ? (
        <ExerciseBadge label="Single Choice" help="Wähle die passende Antwort aus." />
      ) : (
        <ExerciseBadge label="Multiple Choice" help="Wähle alle passenden Antworten aus." />
      )}
      <PreviewTask handle={task} />
      <div className="choice-options">
        {options.map(({ text, isCorrect }) => {
          const isSelected = selected.has(text.id)
          return (
            <label
              key={text.id}
              className={clsx(
                "choice-card",
                isChecked &&
                  isSelected &&
                  (isCorrect.get() ? "choice-card--correct" : "choice-card--incorrect"),
              )}
            >
              <PreviewRichText handle={text} inline />
              <input
                type={single ? "radio" : "checkbox"}
                name={single ? `choice-${task.id}` : undefined}
                checked={isSelected}
                disabled={isChecked}
                onChange={(event) => toggle(text.id, event.currentTarget.checked)}
              />
            </label>
          )
        })}
      </div>
      <CheckBar
        status={status}
        canCheck={canCheck}
        onCheck={check}
        onRetry={() => {
          setSelected(new Set())
          reset()
        }}
      />
    </section>
  )
}
