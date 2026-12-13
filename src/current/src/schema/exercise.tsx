import { useEditor, EditorMode } from "@editor/editor"
import { createElement, type ReactNode } from "react"

import { block, type StoredBlock } from "./block.ts"
import type { ObjectFields } from "./object.ts"
import {
  isTaggedObject,
  taggedObject,
  type StoredTaggedObject,
  type TaggedSnapshot,
} from "./tagged-object.ts"

type ExerciseRenderProps<
  UnitType extends string,
  UnitFields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
> = { unit: StoredBlock<UnitType, UnitFields> } & (
  | { mode: EditorMode.EditingContent; answer: undefined; feedback: undefined }
  | {
      mode: EditorMode.Answering
      answer: StoredTaggedObject<UnitType, AnswerFields>
      feedback: StoredTaggedObject<UnitType, FeedbackFields> | undefined
      checked: boolean
    }
  | {
      mode: EditorMode.GivingFeedback | EditorMode.ViewingFeedback
      answer: StoredTaggedObject<UnitType, AnswerFields> | undefined
      feedback: StoredTaggedObject<UnitType, FeedbackFields> | undefined
    }
)

export function exercise<
  const UnitType extends string,
  UnitFields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
>({
  unit,
  answer,
  feedback,
  hasAnswer,
  grade,
  render,
}: {
  unit: { type: UnitType; fields: UnitFields }
  answer: { fields: AnswerFields }
  feedback: { fields: FeedbackFields }
  hasAnswer: (answer: StoredTaggedObject<UnitType, AnswerFields>) => boolean
  grade?: (
    unit: StoredBlock<UnitType, UnitFields>,
    answer: StoredTaggedObject<UnitType, AnswerFields>,
  ) => TaggedSnapshot<UnitType, FeedbackFields> | null
  render: (
    props: ExerciseRenderProps<UnitType, UnitFields, AnswerFields, FeedbackFields>,
  ) => ReactNode
}) {
  const answerSchema = taggedObject({ ...answer, type: unit.type })
  const feedbackSchema = taggedObject({ ...feedback, type: unit.type })
  const unitBlock = block({
    ...unit,
    render: function ExerciseView({ value }) {
      const editor = useEditor()
      const { mode, answers, feedbacks } = editor

      if (mode === EditorMode.EditingContent) {
        return createElement(render, { unit: value, mode, answer: undefined, feedback: undefined })
      }

      const answer =
        mode === EditorMode.Answering || Object.hasOwn(answers.snapshot(), value.id)
          ? answers.getOrCreate(value.id, () => answerSchema.defaultValue())
          : undefined
      if (answer && !isTaggedObject(answerSchema, answer)) {
        throw new Error("Antwort passt nicht zur Aufgabe.")
      }

      if (mode === EditorMode.Answering) {
        if (!answer) throw new Error("Missing answer.")
        const checked = editor.evaluations.snapshot()[value.id] !== undefined
        const feedback = checked
          ? editor.evaluations.getOrCreate(value.id, () => feedbackSchema.defaultValue())
          : undefined
        if (feedback && !isTaggedObject(feedbackSchema, feedback))
          throw new Error("Evaluation does not match exercise.")
        return createElement(render, { unit: value, mode, answer, feedback, checked })
      }

      const feedback =
        mode === EditorMode.GivingFeedback || Object.hasOwn(feedbacks.snapshot(), value.id)
          ? feedbacks.getOrCreate(value.id, () => feedbackSchema.defaultValue())
          : undefined
      if (feedback && !isTaggedObject(feedbackSchema, feedback)) {
        throw new Error("Feedback passt nicht zur Aufgabe.")
      }

      return createElement(render, { unit: value, mode, answer, feedback })
    },
  })
  return Object.assign(unitBlock, {
    answer: answerSchema,
    feedback: feedbackSchema,
    evaluate(value: StoredBlock<string, {}>, response: StoredTaggedObject<string, {}>) {
      if (value.definition !== unitBlock || !isTaggedObject(answerSchema, response)) {
        throw new TypeError("Answer does not match exercise.")
      }
      // Definition identity verifies unit fields at this boundary.
      if (!grade) return undefined
      return {
        hasAnswer: hasAnswer(response),
        grade: () => grade(value as StoredBlock<UnitType, UnitFields>, response),
      }
    },
    grade,
  })
}
