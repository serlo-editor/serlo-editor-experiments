import { ExerciseBadge } from "../components/ExerciseBadge"
import { array, richText, unit } from "../schema"
import { AnswerList, answerDefinition, FieldLabel, TaskField, taskDefinition } from "./shared"

export const TextInput = unit({
  type: "text-input",
  fields: {
    task: richText({ definition: taskDefinition }),
    /** every listed answer is accepted as correct */
    answers: array(richText({ definition: answerDefinition })),
  },
  render: ({ handle }) => (
    <div className="exercise">
      <ExerciseBadge label="Texteingabe" help="Lernende tippen ihre Antwort ein." />
      <TaskField handle={handle.field("task")} />
      <FieldLabel hint="Jede dieser Eingaben wird als richtig gewertet. Groß- und Kleinschreibung zählt nicht.">
        Richtige Antworten
      </FieldLabel>
      <AnswerList answers={handle.field("answers")} addLabel="Weitere Antwort hinzufügen" />
    </div>
  ),
})
