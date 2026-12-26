import { useEditor, EditorMode, type Editor } from "@editor/editor"
import { createElement, type ReactNode } from "react"

import { BlockModel, type BlockModelClass } from "./block-model.ts"
import {
  blockFromModel,
  type BlockDefinition,
  type BlockSnapshot,
  type StoredBlock,
} from "./block.ts"
import type { ObjectFields, ObjectSnapshot } from "./object.ts"
import {
  isTaggedObject,
  taggedObject,
  type StoredTaggedObject,
  type TaggedObjectDefinition,
  type TaggedSnapshot,
} from "./tagged-object.ts"

type ExerciseRenderProps<
  UnitType extends string,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
  Result,
  Unit,
> = {
  unit: Unit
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

type ExerciseInspection<Result> = {
  readonly supportsEvaluation: boolean
  inspect(
    value: StoredBlock<string, {}>,
    editor: Pick<Editor, "answers">,
  ): ResponseInspection<Result>
}

export type StoredExercise = StoredBlock<string, {}> & {
  readonly definition: ExerciseInspection<unknown>
}

type ExerciseViewProps<Value> = {
  value: Value
  /** Display the learner response read-only with any available automatic feedback. */
  review?: boolean | undefined
}

export interface ExerciseDefinition<
  Type extends string,
  Fields extends ObjectFields,
  AnswerFields extends ObjectFields,
  FeedbackFields extends ObjectFields,
  Result,
  API = {},
>
  extends BlockDefinition<Type, Fields, API>, ExerciseInspection<Result> {
  readonly answer: TaggedObjectDefinition<Type, AnswerFields>
  readonly feedback: TaggedObjectDefinition<Type, FeedbackFields>
  render(props: ExerciseViewProps<StoredBlock<Type, Fields, this> & API>): ReactNode
}

type UnitDeclaration = { readonly type: string; readonly fields: ObjectFields }
type UnitAPI<Unit extends UnitDeclaration> = Unit extends { readonly prototype: infer Instance }
  ? Omit<Instance, keyof StoredBlock<Unit["type"], Unit["fields"]>>
  : {}

type DefinitionFor<
  Unit extends UnitDeclaration,
  Answer extends ObjectFields,
  Feedback extends ObjectFields,
  Result,
> = ExerciseDefinition<Unit["type"], Unit["fields"], Answer, Feedback, Result, UnitAPI<Unit>>

type LiveUnitFor<
  Unit extends UnitDeclaration,
  Answer extends ObjectFields,
  Feedback extends ObjectFields,
  Result,
> = ReturnType<DefinitionFor<Unit, Answer, Feedback, Result>["bind"]>

export function exercise<
  const Unit extends UnitDeclaration,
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
  unit: Unit & ({ readonly prototype?: never } | BlockModelClass<Unit["type"], Unit["fields"]>)
  answer: { fields: AnswerFields }
  feedback: { fields: FeedbackFields }
  hasAnswer: (
    unit: BlockSnapshot<Unit["type"], Unit["fields"]>,
    answer: TaggedSnapshot<Unit["type"], AnswerFields>,
  ) => boolean
  /** If the response is ready, return a pure calculation of its automatic feedback. */
  prepareEvaluation?: (
    unit: BlockSnapshot<Unit["type"], Unit["fields"]>,
    answer: TaggedSnapshot<Unit["type"], AnswerFields>,
  ) => (() => Result) | undefined
  render: (
    props: ExerciseRenderProps<
      Unit["type"],
      AnswerFields,
      FeedbackFields,
      Result,
      LiveUnitFor<Unit, AnswerFields, FeedbackFields, Result>
    >,
  ) => ReactNode
}): DefinitionFor<Unit, AnswerFields, FeedbackFields, Result> {
  type UnitType = Unit["type"]
  type UnitFields = Unit["fields"]
  type LiveUnit = LiveUnitFor<Unit, AnswerFields, FeedbackFields, Result>
  const type: UnitType = unit.type
  const fields: UnitFields = unit.fields
  const Model = typeof unit === "function" ? unit : BlockModel(type, fields)
  const answerSchema = taggedObject({ ...answer, type })
  const feedbackSchema = taggedObject({ ...feedback, type })
  // The chosen constructor supplies UnitAPI; a declaration has no extra members.
  const unitBlock = blockFromModel(
    Model as BlockModelClass<UnitType, UnitFields, UnitAPI<Unit>>,
    ExerciseView,
  )
  const definition = Object.assign(unitBlock, {
    answer: answerSchema,
    feedback: feedbackSchema,
    supportsEvaluation: prepareEvaluation !== undefined,
    inspect,
  })
  return definition

  function ExerciseView({ value, review = false }: ExerciseViewProps<LiveUnit>) {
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
          if (editor.mode === mode) answers.set(id, { ...fields, type })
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
          if (editor.mode === mode) feedbacks.set(id, { ...fields, type })
        },
      })
    }
    return createElement(render, { ...props, mode })
  }

  /** Inspect a bound exercise by definition, using its stable ID to look up the response. */
  function inspect(value: StoredBlock<string, {}>, { answers }: Pick<Editor, "answers">) {
    if (!isUnit(value)) throw new Error("Aufgabe passt nicht zur Definition.")
    return inspectResponse(value.snapshot(), readAnswer(answers, value.id))
  }

  function isUnit(value: StoredBlock<string, {}>): value is LiveUnit {
    return value.definition === definition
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
    if (answer !== undefined && !isTaggedObject(answerSchema, answer)) {
      throw new Error("Antwort passt nicht zur Aufgabe.")
    }
    return answer?.snapshot()
  }

  function readFeedback(feedbacks: Editor["feedbacks"], id: string) {
    const feedback = feedbacks.get(id)
    if (feedback !== undefined && !isTaggedObject(feedbackSchema, feedback)) {
      throw new Error("Feedback passt nicht zur Aufgabe.")
    }
    return feedback
  }
}
