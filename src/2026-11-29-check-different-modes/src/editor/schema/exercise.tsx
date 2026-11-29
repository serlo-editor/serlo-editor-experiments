import { FlatDocumentStore } from "@editor/store"
import { useWorksheet, WorksheetMode } from "@editor/worksheet"
import { createElement, useEffect, useMemo, type ReactNode } from "react"

import { block, type StoredBlock } from "./block.ts"
import type { ObjectFields } from "./object.ts"
import {
  isTaggedObject,
  taggedObject,
  type StoredTaggedObject,
  type TaggedSnapshot,
} from "./tagged-object.ts"
import type { AnySchema, SnapshotOf, StoredValueOf } from "./types.ts"

type ExerciseRenderProps<
  UnitType extends string,
  UnitFields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
> = { unit: StoredBlock<UnitType, UnitFields> } & (
  | { mode: WorksheetMode.EditingContent; answer: undefined; feedback: undefined }
  | {
      mode: WorksheetMode.Answering
      answer: StoredTaggedObject<UnitType, AnswerFields>
      feedback: undefined
    }
  | {
      mode: WorksheetMode.GivingFeedback | WorksheetMode.ViewingFeedback
      answer: StoredTaggedObject<UnitType, AnswerFields>
      feedback: StoredTaggedObject<UnitType, FeedbackFields>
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
  grade,
  render,
}: {
  unit: { type: UnitType; fields: UnitFields }
  answer: { fields: AnswerFields }
  feedback: { fields: FeedbackFields }
  /** Initializes missing feedback when giving feedback; undefined uses the schema default. */
  grade: (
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
      const { mode, answers, feedbacks } = useWorksheet()

      const storedAnswer = mode === WorksheetMode.EditingContent ? undefined : answers.get(value.id)
      const missingAnswer = useMemo(
        () =>
          mode === WorksheetMode.GivingFeedback || mode === WorksheetMode.ViewingFeedback
            ? storedAnswer
              ? null
              : createTransient(answerSchema, answerSchema.defaultValue())
            : null,
        [mode, storedAnswer],
      )
      useEffect(() => () => missingAnswer?.store.dispose(), [missingAnswer])

      const answer =
        mode === WorksheetMode.Answering
          ? answers.getOrCreate(value.id, () => answerSchema.defaultValue())
          : (storedAnswer ?? missingAnswer?.value)
      const storedFeedback =
        mode === WorksheetMode.GivingFeedback || mode === WorksheetMode.ViewingFeedback
          ? feedbacks.get(value.id)
          : undefined
      const missingFeedback = useMemo(
        () =>
          mode === WorksheetMode.ViewingFeedback &&
          !storedFeedback &&
          answer &&
          isTaggedObject(answerSchema, answer)
            ? createTransient(feedbackSchema, grade(value, answer) ?? feedbackSchema.defaultValue())
            : null,
        [mode, storedFeedback, answer],
      )
      useEffect(() => () => missingFeedback?.store.dispose(), [missingFeedback])
      if (mode === WorksheetMode.EditingContent) {
        return createElement(render, { unit: value, mode, answer: undefined, feedback: undefined })
      }
      if (!answer || !isTaggedObject(answerSchema, answer)) {
        throw new Error("Antwort passt nicht zur Aufgabe.")
      }
      if (mode === WorksheetMode.Answering) {
        return createElement(render, { unit: value, mode, answer, feedback: undefined })
      }

      const feedback =
        mode === WorksheetMode.GivingFeedback
          ? feedbacks.getOrCreate(
              value.id,
              () => grade(value, answer) ?? feedbackSchema.defaultValue(),
            )
          : (storedFeedback ?? missingFeedback?.value)
      if (!feedback || !isTaggedObject(feedbackSchema, feedback)) {
        throw new Error("Feedback passt nicht zur Aufgabe.")
      }

      return createElement(render, { unit: value, mode, answer, feedback })
    },
  })
  return Object.assign(unitBlock, { answer: answerSchema, feedback: feedbackSchema })
}

function createTransient<Definition extends AnySchema>(
  schema: Definition,
  snapshot: SnapshotOf<Definition>,
): { store: FlatDocumentStore; value: StoredValueOf<Definition> } {
  const store = new FlatDocumentStore()
  return { store, value: schema.bind(store, schema.create(store, snapshot)) }
}
