import { type Editor, EditorMode, useEditor } from "@editor/editor"
import type { DocumentStore, NodeRefs } from "@editor/store"
import { isObject } from "@editor/utils"
import { createElement, type ReactNode } from "react"

import { block, type StoredBlock } from "./block.ts"
import { ExerciseControls, ExerciseSettings } from "./ExerciseControls.tsx"
import { interactionOverride, resolveInteraction, type CheckSource } from "./interaction.ts"
import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import { cell, string } from "./primitives.ts"
import {
  isTaggedObject,
  taggedObject,
  type StoredTaggedObject,
  type TaggedObjectDefinition,
  type TaggedSnapshot,
} from "./tagged-object.ts"

type Evaluation = { readonly correct: boolean }
const feedbackFields = {
  evaluation: cell(
    "evaluation",
    (value): value is Evaluation | null =>
      value === null || (isObject(value) && typeof value.correct === "boolean"),
    null,
  ),
  teacherComment: string(),
}

type ExerciseFields = { interaction: typeof interactionOverride }

export interface ExerciseInteraction {
  canAnswer: boolean
  showCheckButton: boolean
  canCheck: boolean
  canRetry: boolean
  attemptsRemaining: number | "unlimited" | null
  check(): boolean
  retry(): boolean
}

export function exercise<
  const Type extends string,
  Fields extends ObjectFields,
  AnswerFields extends ObjectFields,
  Details extends ObjectFields,
>({
  unit,
  answer,
  feedback,
  hasAnswer,
  grade,
  resetAnswer,
  render,
}: {
  unit: { type: Type; fields: Fields & { interaction?: never } }
  answer: { fields: AnswerFields }
  feedback: { fields: Details & { evaluation?: never; teacherComment?: never } }
  hasAnswer: (
    unit: StoredBlock<Type, Fields & ExerciseFields>,
    answer: TaggedSnapshot<Type, AnswerFields>,
  ) => boolean
  grade?: (
    unit: StoredBlock<Type, Fields & ExerciseFields>,
    answer: TaggedSnapshot<Type, AnswerFields>,
  ) => (Evaluation & { details?: ObjectSnapshot<Details> }) | null
  resetAnswer?: (
    unit: StoredBlock<Type, Fields & ExerciseFields>,
    answer: TaggedSnapshot<Type, AnswerFields> | undefined,
  ) => TaggedSnapshot<Type, AnswerFields> | undefined
  render: (props: {
    unit: StoredBlock<Type, Fields & ExerciseFields>
    mode: EditorMode
    answer: TaggedSnapshot<Type, AnswerFields> | undefined
    feedback: TaggedSnapshot<Type, Details & typeof feedbackFields> | undefined
    interaction: ExerciseInteraction
    disabled: boolean
    onAnswer: (answer: ObjectSnapshot<AnswerFields>) => boolean
  }) => ReactNode
}) {
  const { type } = unit
  const answerSchema = taggedObject<Type, AnswerFields>({ type, fields: answer.fields })
  const feedbackSchema = taggedObject<Type, Details & typeof feedbackFields>({
    type,
    fields: { ...feedback.fields, ...feedbackFields },
  })
  const definition = block<Type, Fields & ExerciseFields>({
    type,
    fields: { ...unit.fields, interaction: interactionOverride },
    render: function ExerciseView({ value }) {
      const editor = useEditor()
      const { mode } = editor
      const actions = operations(editor, value)
      const editing = mode === EditorMode.EditingContent
      const visible = !editing && mode !== EditorMode.ReadOnly
      const feedback = visible ? actions.feedback() : undefined
      const answering = mode === EditorMode.Answering
      const canAnswer = answering && actions.canAnswer()
      const interaction: ExerciseInteraction = {
        canAnswer,
        showCheckButton: canAnswer && actions.interaction().type === "individual",
        canCheck: canAnswer && actions.canCheck("individual"),
        canRetry: answering && actions.canRetry(),
        attemptsRemaining: answering ? actions.attemptsRemaining() : null,
        check: () => actions.checkExercise("individual"),
        retry: actions.retryExercise,
      }
      return (
        <>
          {createElement(render, {
            unit: value,
            mode,
            answer: visible ? actions.answer() : undefined,
            feedback,
            interaction,
            disabled: !canAnswer,
            onAnswer: actions.answerExercise,
          })}
          {editing && (
            <ExerciseSettings
              override={value.interaction}
              automatic={!!grade}
              defaults={editor.defaultInteraction()}
            />
          )}
          {visible && (
            <ExerciseControls
              mode={mode}
              interaction={interaction}
              actions={actions}
              evaluation={feedback?.evaluation}
              comment={feedback?.teacherComment ?? ""}
              automatic={!!grade}
            />
          )}
        </>
      )
    },
  })

  return {
    ...definition,
    answer: answerSchema,
    feedback: feedbackSchema,
    hasAnswer,
    grade,
    bind<Refs extends NodeRefs>(store: DocumentStore<Refs>, ref: Refs["map"]) {
      const value = definition.bind(store, ref)
      return Object.assign(value, { operations: (editor: Editor) => operations(editor, value) })
    },
  }

  // Read live state on every action, including callbacks retained across a mode or settings change.
  function operations(editor: Editor, value: StoredBlock<Type, Fields & ExerciseFields>) {
    const { id } = value
    const interaction = () =>
      resolveInteraction(editor.defaultInteraction(), value.interaction.get(), !!grade)
    const answer = () => read(answerSchema, editor.answers.get(id))
    const feedback = () => read(feedbackSchema, editor.feedbacks.get(id))
    const evaluated = () => feedback()?.evaluation != null
    const attempts = () => editor.attempts.get(id)?.get() ?? 0

    function attemptsRemaining() {
      const settings = interaction()
      if (!("maxAttempts" in settings)) return null
      return settings.maxAttempts === "unlimited"
        ? "unlimited"
        : Math.max(0, settings.maxAttempts - attempts())
    }

    function canAnswer() {
      return editor.mode === EditorMode.Answering && !evaluated() && attemptsRemaining() !== 0
    }

    function answerExercise(fields: ObjectSnapshot<AnswerFields>) {
      if (!canAnswer()) return false
      const next = { ...fields, type }
      editor.batch(() => {
        editor.answers.set(id, next)
        editor.feedbacks.remove(id)
      })
      return true
    }

    function answered() {
      const response = answer()
      return response && hasAnswer(value, response) ? response : undefined
    }

    function canCheck(source: CheckSource) {
      return !!grade && interaction().type === source && canAnswer() && !!answered()
    }

    function checkExercise(source: CheckSource) {
      if (!canCheck(source)) return false
      return autoEvaluate()
    }

    function canRetry() {
      const remaining = attemptsRemaining()
      return (
        editor.mode === EditorMode.Answering && remaining !== null && remaining !== 0 && evaluated()
      )
    }

    function retryExercise() {
      if (!canRetry()) return false
      const reset = resetAnswer?.(value, answer())
      editor.batch(() => {
        if (reset) editor.answers.set(id, reset)
        else editor.answers.remove(id)
        editor.feedbacks.remove(id)
      })
      return true
    }

    function canEvaluate() {
      return (
        editor.mode === EditorMode.GivingFeedback &&
        interaction().type !== "collect-only" &&
        !evaluated() &&
        attemptsRemaining() !== 0 &&
        !!answered()
      )
    }

    function evaluate(correct?: boolean) {
      if (!canEvaluate()) return false
      return correct === undefined ? autoEvaluate() : recordEvaluation({ correct })
    }

    function autoEvaluate() {
      const response = answered()
      const result = response && grade?.(value, response)
      return result ? recordEvaluation(result) : false
    }

    function recordEvaluation({
      correct,
      details,
    }: Evaluation & { details?: ObjectSnapshot<Details> }) {
      const count = attempts() + 1
      if (!Number.isSafeInteger(count)) throw new RangeError("Attempt count overflow.")
      const next = {
        ...feedbackSchema.defaultValue(),
        ...details,
        type,
        evaluation: { correct },
        teacherComment: feedback()?.teacherComment ?? "",
      }
      editor.batch(() => {
        editor.feedbacks.set(id, next)
        editor.attempts.set(id, count)
      })
      return true
    }

    function comment(teacherComment: string) {
      if (editor.mode !== EditorMode.GivingFeedback) return false
      const next = { ...(feedback() ?? feedbackSchema.defaultValue()), teacherComment }
      editor.feedbacks.set(id, next)
      return true
    }

    return {
      interaction,
      answer,
      feedback,
      hasAnswer: () => !!answered(),
      attemptsRemaining,
      canAnswer,
      answerExercise,
      canCheck,
      checkExercise,
      canRetry,
      retryExercise,
      canEvaluate,
      evaluate,
      comment,
    }
  }
}

function read<Type extends string, Fields extends ObjectFields>(
  definition: TaggedObjectDefinition<Type, Fields>,
  value: StoredTaggedObject | undefined,
) {
  if (!value) return undefined
  if (!isTaggedObject(definition, value))
    throw new TypeError("Learner data belongs to another exercise type.")
  return value.snapshot()
}
