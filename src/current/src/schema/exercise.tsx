import { useEditor, EditorMode, type Editor } from "@editor/editor"
import type { DocumentStore, Ref } from "@editor/store"
import { createElement, type ReactNode } from "react"

import { block, type BlockSnapshot, type StoredBlock } from "./block.ts"
import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import { taggedObject, type StoredTaggedObject, type TaggedSnapshot } from "./tagged-object.ts"
import { isBoundToSchema } from "./utils.ts"

export function exercise<
  const UnitType extends string,
  UnitFields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
  Result = never,
>({
  unit,
  answer,
  feedback,
  hasAnswer,
  prepareEvaluation,
  render,
}: {
  unit: { type: UnitType; fields: UnitFields }
  answer: { fields: AnswerFields }
  feedback: { fields: FeedbackFields }
  hasAnswer: (
    unit: BlockSnapshot<UnitType, UnitFields>,
    answer: TaggedSnapshot<UnitType, AnswerFields>,
  ) => boolean
  /** If the response is ready, return a pure calculation of its automatic feedback. */
  prepareEvaluation?: (
    unit: BlockSnapshot<UnitType, UnitFields>,
    answer: TaggedSnapshot<UnitType, AnswerFields>,
  ) => (() => Result) | undefined
  render: (
    props: ExerciseRenderProps<UnitType, UnitFields, AnswerFields, FeedbackFields, Result>,
  ) => ReactNode
}) {
  const answerSchema = taggedObject({ ...answer, type: unit.type })
  const feedbackSchema = taggedObject({ ...feedback, type: unit.type })
  const Unit = block({
    ...unit,
    render: function ExerciseView({ value, review = false }) {
      const editor = useEditor()
      const { mode, answers, feedbacks } = editor
      if (mode === EditorMode.EditingContent) return createElement(render, { unit: value, mode })

      const id = value.id
      const answer = readAnswer(answers, id)
      if (mode === EditorMode.Answering && !review) {
        return createElement(render, {
          unit: value,
          mode,
          answer,
          setAnswer(fields) {
            if (editor.mode === mode) answers.set(id, { ...fields, type: unit.type })
          },
        })
      }

      const feedback = mode === EditorMode.Answering ? undefined : readFeedback(feedbacks, id)
      const response = inspectResponse(value.snapshot(), answer)
      const automaticFeedback = response.kind === "evaluable" ? response.evaluate() : undefined
      const props = { unit: value, answer, feedback, automaticFeedback }
      if (mode === EditorMode.GivingFeedback) {
        return createElement(render, {
          ...props,
          mode,
          setFeedback(fields) {
            if (editor.mode === mode) feedbacks.set(id, { ...fields, type: unit.type })
          },
        })
      }
      return createElement(render, { ...props, mode })
    },
  })

  return class Exercise extends Unit {
    static readonly answer = answerSchema
    static readonly feedback = feedbackSchema
    static readonly supportsEvaluation = prepareEvaluation !== undefined

    static override bind(store: DocumentStore, ref: Ref) {
      const value = super.bind(store, ref)
      // Block.bind sets definition to its receiver, which is the exercise class here.
      return value as StoredBlock<UnitType, UnitFields, typeof Exercise>
    }

    /** Inspect a bound exercise by definition, using its stable ID to look up the response. */
    static inspect(value: StoredBlock<string, {}>, { answers }: Pick<Editor, "answers">) {
      if (!Exercise.#isUnit(value)) throw new Error("Aufgabe passt nicht zur Definition.")
      return inspectResponse(value.snapshot(), readAnswer(answers, value.id))
    }

    static #isUnit(value: StoredBlock<string, {}>): value is StoredBlock<UnitType, UnitFields> {
      return value.definition === Exercise
    }
  }

  function inspectResponse(
    content: BlockSnapshot<UnitType, UnitFields>,
    answer: TaggedSnapshot<UnitType, AnswerFields> | undefined,
  ): ResponseInspection<Result> {
    if (answer === undefined || !hasAnswer(content, answer)) return { kind: "noAnswer" }
    const evaluate = prepareEvaluation?.(content, answer)
    return evaluate ? { kind: "evaluable", evaluate } : { kind: "answeredWithoutEvaluation" }
  }

  function readAnswer(answers: Editor["answers"], id: string) {
    const answer = answers.get(id)
    if (answer !== undefined && !isBoundToSchema(answerSchema, answer)) {
      throw new Error("Antwort passt nicht zur Aufgabe.")
    }
    return answer?.snapshot()
  }

  function readFeedback(feedbacks: Editor["feedbacks"], id: string) {
    const feedback = feedbacks.get(id)
    if (feedback !== undefined && !isBoundToSchema(feedbackSchema, feedback)) {
      throw new Error("Feedback passt nicht zur Aufgabe.")
    }
    return feedback
  }
}

type ExerciseRenderProps<
  UnitType extends string,
  UnitFields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
  Result,
> = {
  unit: StoredBlock<UnitType, UnitFields>
  answer?: TaggedSnapshot<UnitType, AnswerFields> | undefined
  feedback?: StoredTaggedObject<UnitType, FeedbackFields> | undefined
  automaticFeedback?: Result | undefined
} & (
  | {
      mode: EditorMode.EditingContent | EditorMode.ViewingFeedback
      setAnswer?: never
      setFeedback?: never
    }
  | {
      mode: EditorMode.Answering
      setAnswer?: (answer: ObjectSnapshot<AnswerFields>) => void
      setFeedback?: never
    }
  | {
      mode: EditorMode.GivingFeedback
      setAnswer?: never
      setFeedback: (feedback: ObjectSnapshot<FeedbackFields>) => void
    }
)

type ResponseInspection<Result> =
  | { kind: "noAnswer" }
  | { kind: "answeredWithoutEvaluation" }
  | { kind: "evaluable"; evaluate: () => Result }
