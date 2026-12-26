import { EditorMode } from "@editor/editor"
import { array, blockRecipe, exercise, string } from "@editor/schema"

import {
  ChoiceAuthoring,
  ChoiceLearner,
  choiceComment,
  choiceFields,
  isVisible,
} from "../shared-components/choice/Choice.tsx"

const multipleChoiceUnit = blockRecipe("multiple-choice", ({ field }) => {
  const task = field(choiceFields.task)
  const options = field(choiceFields.options)
  return {
    fields: { task, options },
    methods: { visibleOptions: () => options.read().snapshot().filter(isVisible) },
  }
})

export const MultipleChoice = exercise({
  unit: multipleChoiceUnit,
  answer: { fields: { selected: array(string(), { defaultLength: 0 }) } },
  feedback: { fields: { comment: choiceComment } },
  hasAnswer: ({ options }, { selected }) =>
    options.some((option) => isVisible(option) && selected.includes(option.id)),
  prepareEvaluation:
    ({ options }, { selected }) =>
    () => {
      const selection = new Set(selected)
      const visible = options.filter(isVisible)
      return {
        correct: visible.every((option) => option.correct === selection.has(option.id)),
        incorrectSelections: new Set(
          visible
            .filter((option) => !option.correct && selection.has(option.id))
            .map(({ id }) => id),
        ),
      }
    },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <ChoiceAuthoring task={unit.task} options={unit.options} />

    const options = unit.visibleOptions()
    const selected = options.filter(({ id }) => answer?.selected.includes(id)).map(({ id }) => id)

    return (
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
        comment={feedback?.comment}
        startFeedback={
          setFeedback && (() => setFeedback({ comment: choiceComment.defaultValue() }))
        }
      />
    )
  },
})
