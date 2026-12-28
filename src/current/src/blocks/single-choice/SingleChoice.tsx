import { EditorMode } from "@editor/editor"
import { exercise, string } from "@editor/schema"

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

export const SingleChoice = exercise({
  unit: { type: "single-choice", fields: choiceFields },
  answer: { fields: { selected: string() } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ options }, { selected }) =>
    selected !== "" && options.some((option) => option.id === selected && isVisible(option)),
  prepareEvaluation({ options }, { selected }) {
    let solution: (typeof options)[number] | undefined
    for (const option of options) {
      if (!option.correct || !isVisible(option)) continue
      if (solution) return
      solution = option
    }
    if (!solution) return
    return () => {
      const correct = selected === solution.id
      return { correct, incorrectSelections: new Set(correct ? [] : [selected]) }
    }
  },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <ChoiceAuthoring single task={unit.task} options={unit.options} />

    return (
      <ExerciseReview
        exerciseId={unit.id}
        comment={feedback?.comment}
        start={setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))}
      >
        <ChoiceLearner
          single
          task={unit.task}
          options={unit.options.children().filter((option) => isVisible(option.snapshot()))}
          selected={answer?.selected ? [answer.selected] : []}
          automaticFeedback={automaticFeedback}
          onSelect={setAnswer && ((selected) => setAnswer({ selected }))}
        />
      </ExerciseReview>
    )
  },
})
