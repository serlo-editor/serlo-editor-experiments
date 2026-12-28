import { EditorMode } from "@editor/editor"
import { array, exercise, string } from "@editor/schema"

import {
  ChoiceAuthoring,
  ChoiceLearner,
  choiceFields,
  isVisible,
} from "../shared-components/choice/Choice.tsx"
import {
  ExerciseReview,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"

export const MultipleChoice = exercise({
  unit: { type: "multiple-choice", fields: choiceFields },
  answer: { fields: { selected: array(string(), { defaultLength: 0 }) } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ options }, { selected }) =>
    options.some((option) => isVisible(option) && selected.includes(option.id)),
  prepareEvaluation:
    ({ options }, { selected }) =>
    () => {
      const selection = new Set(selected)
      const incorrectSelections = new Set<string>()
      let correct = true

      for (const option of options) {
        if (!isVisible(option)) continue
        const isSelected = selection.has(option.id)
        if (option.correct !== isSelected) correct = false
        if (!option.correct && isSelected) incorrectSelections.add(option.id)
      }

      return { correct, incorrectSelections }
    },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <ChoiceAuthoring task={unit.task} options={unit.options} />

    const options = unit.options.children().filter((option) => isVisible(option.snapshot()))
    const selected = options.filter(({ id }) => answer?.selected.includes(id)).map(({ id }) => id)

    return (
      <ExerciseReview
        exerciseId={unit.id}
        comment={feedback?.comment}
        start={setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))}
      >
        <ChoiceLearner
          task={unit.task}
          options={options}
          selected={selected}
          automaticFeedback={automaticFeedback}
          onSelect={
            setAnswer &&
            ((id, checked) =>
              setAnswer({
                selected: checked
                  ? [...selected, id]
                  : selected.filter((selectedId) => selectedId !== id),
              }))
          }
        />
      </ExerciseReview>
    )
  },
})
