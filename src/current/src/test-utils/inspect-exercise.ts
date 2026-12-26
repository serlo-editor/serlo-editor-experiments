import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import type { ExerciseDefinition } from "@editor/schema/exercise.tsx"
import type { ObjectFields, ObjectSnapshot } from "@editor/schema/object.ts"

type ExerciseTestResult<Result> =
  | { kind: "noAnswer" }
  | { kind: "answeredWithoutEvaluation" }
  | { kind: "evaluated"; result: Result }

export function inspectExercise<
  Type extends string,
  Unit extends ObjectFields,
  Answer extends ObjectFields,
  Feedback extends ObjectFields,
  Result,
>(
  schema: ExerciseDefinition<Type, Unit, Answer, Feedback, Result, {}>,
  scenario: { unit?: Partial<ObjectSnapshot<Unit>>; answer?: ObjectSnapshot<Answer> },
): ExerciseTestResult<Result> {
  const content = { ...schema.defaultValue(), ...scenario.unit }
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema,
    answersSchema: record(schema.answer),
    feedbacksSchema: record(schema.feedback),
    initialSnapshot: {
      content,
      answers:
        scenario.answer === undefined
          ? {}
          : { [content.id]: { ...scenario.answer, type: schema.type } },
      feedbacks: {},
      attempts: {},
    },
  })
  try {
    const response = schema.inspect(editor.content, editor)
    return response.kind === "evaluable"
      ? { kind: "evaluated", result: response.evaluate() }
      : response
  } finally {
    editor.dispose()
  }
}
