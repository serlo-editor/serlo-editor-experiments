import { EditorMode } from "@editor/editor"
import { exercise, string } from "@editor/schema"

import {
  ChoiceAuthoring,
  ChoiceLearner,
  choiceComment,
  choiceFields,
  isVisible,
} from "../shared-components/choice/Choice.tsx"

export const SingleChoice = exercise({
  unit: { type: "single-choice", fields: choiceFields },
  answer: { fields: { selected: string() } },
  feedback: { fields: { comment: choiceComment } },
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
      <ChoiceLearner
        single
        task={unit.task}
        options={unit.options.snapshot().filter(isVisible)}
        selected={answer?.selected ? [answer.selected] : []}
        automaticFeedback={automaticFeedback}
        onSelect={setAnswer && ((selected) => setAnswer({ selected }))}
        comment={feedback?.comment}
        startFeedback={
          setFeedback && (() => setFeedback({ comment: choiceComment.defaultValue() }))
        }
      />
    )
  },
})
