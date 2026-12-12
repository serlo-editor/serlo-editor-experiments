import { Circle, CircleCheck, Square, SquareCheck } from "lucide-react"

import { ExerciseBadge } from "../components/ExerciseBadge"
import { array, boolean, object, richText, unit } from "../schema"
import type { HandleOf } from "../schema/types"
import {
  AddButton,
  AnswerRow,
  emptyInlineText,
  FieldLabel,
  insertAndFocus,
  optionDefinition,
  removeAndFocus,
  TaskField,
  taskDefinition,
} from "./shared"

const choiceFields = {
  task: richText({ definition: taskDefinition }),
  options: array(
    object({ isCorrect: boolean(), text: richText({ definition: optionDefinition }) }),
  ),
}

export const SingleChoice = unit({
  type: "single-choice",
  fields: choiceFields,
  render: ({ handle }) => <ChoiceEditor handle={handle} />,
})

export const MultipleChoice = unit({
  type: "multiple-choice",
  fields: choiceFields,
  render: ({ handle }) => <ChoiceEditor handle={handle} />,
})

export type ChoiceHandle = HandleOf<typeof SingleChoice | typeof MultipleChoice>

function ChoiceEditor({ handle }: { handle: ChoiceHandle }) {
  const single = handle.type === "single-choice"
  const CheckedIcon = single ? CircleCheck : SquareCheck
  const UncheckedIcon = single ? Circle : Square
  const options = handle.field("options")
  const addOption = (index: number) =>
    insertAndFocus(options, index, { isCorrect: false, text: emptyInlineText }, (option) =>
      option.field("text"),
    )

  // single choice: marking one answer correct unmarks all others
  const setCorrect = (index: number, isCorrect: boolean) => {
    if (!single) {
      options.children()[index]?.field("isCorrect").set(isCorrect)
      return
    }
    options.map((option, other) => option.field("isCorrect").set(other === index))
  }

  return (
    <div className="exercise">
      {single ? (
        <ExerciseBadge label="Single Choice" help="Genau eine Antwort ist richtig." />
      ) : (
        <ExerciseBadge label="Multiple Choice" help="Mehrere Antworten können richtig sein." />
      )}
      <TaskField handle={handle.field("task")} />
      <FieldLabel>Antworten</FieldLabel>
      <ul className="answer-list">
        {options.map((option, index) => {
          const text = option.field("text")
          const isCorrect = option.field("isCorrect").get()
          return (
            <li key={text.id}>
              <AnswerRow
                handle={text}
                onRemove={() => options.remove(index)}
                onEnter={() => addOption(index + 1)}
                onDeleteEmpty={() =>
                  removeAndFocus(options, index, (option) => option.field("text"))
                }
              />
              <div className="correctness-slot">
                <label className={isCorrect ? "correctness correctness--correct" : "correctness"}>
                  <input
                    type={single ? "radio" : "checkbox"}
                    className="visually-hidden"
                    checked={isCorrect}
                    onChange={(event) => setCorrect(index, event.currentTarget.checked)}
                  />
                  {isCorrect ? (
                    <CheckedIcon aria-hidden="true" />
                  ) : (
                    <UncheckedIcon aria-hidden="true" />
                  )}
                  {isCorrect ? "Richtig" : "Falsch"}
                </label>
              </div>
            </li>
          )
        })}
      </ul>
      <AddButton onClick={() => addOption(options.length)}>Neue Antwort hinzufügen</AddButton>
    </div>
  )
}
