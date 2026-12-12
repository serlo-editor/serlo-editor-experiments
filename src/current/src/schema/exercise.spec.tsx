import { expect, test } from "bun:test"

import { Editor, EditorContext, EditorMode } from "@editor/editor"
import { renderToStaticMarkup } from "react-dom/server"

import {
  BlockView,
  discriminatedUnion,
  exercise,
  record,
  string,
  taggedObject,
  type SnapshotOf,
} from "./index.ts"

const question = exercise({
  unit: { type: "question", fields: { question: string() } },
  answer: { fields: { response: string() } },
  feedback: { fields: {} },
  hasAnswer: (_, answer) => !!answer.response.trim(),
  grade: (_, answer) => (answer.response === "?" ? null : { correct: answer.response === "42" }),
  render: ({ unit, answer, feedback }) => (
    <>
      {unit.question.get()} {answer?.response} {feedback?.teacherComment}
    </>
  ),
})
const product: SnapshotOf<typeof question> = {
  id: "product",
  type: "question",
  question: "6 × 7?",
  interaction: { type: "individual", maxAttempts: 2 },
}
const other = taggedObject({ type: "other", fields: {} })
const answersSchema = record(discriminatedUnion([question.answer, other]))
const feedbacksSchema = record(discriminatedUnion([question.feedback, other]))

test.each(Object.values(EditorMode))(
  "rendering %s neither creates learner data nor grades an answer",
  (mode) => {
    const editor = open(mode)
    const render = () =>
      renderToStaticMarkup(
        <EditorContext.Provider value={editor}>
          <BlockView value={editor.content} />
        </EditorContext.Provider>,
      )
    expect(render()).toContain("6 × 7?")
    expect(editor.learnerSnapshot()).toEqual({ answers: {}, feedbacks: {}, attempts: {} })
    editor.answers.set("product", { type: "question", response: "42" })
    const html = render()
    if (mode === EditorMode.EditingContent || mode === EditorMode.ReadOnly)
      expect(html).not.toContain("42")
    else expect(html).toContain("42")
    expect(editor.feedbacks.snapshot()).toEqual({})
    expect(editor.attempts.snapshot()).toEqual({})
    editor.dispose()
  },
)

test("answering, checking and retrying recheck live permissions and publish coherent learner data", () => {
  const editor = open(EditorMode.Answering)
  const actions = editor.content.operations(editor)
  const answer = actions.answerExercise
  expect(actions.checkExercise("individual")).toBe(false)
  answer({ response: " " })
  expect(actions.canCheck("individual")).toBe(false)
  answer({ response: "?" })
  expect(actions.checkExercise("individual")).toBe(false)
  answer({ response: "41" })
  expect(actions.checkExercise("collective")).toBe(false)
  expect(editor.attempts.snapshot()).toEqual({})
  const changes: unknown[] = []
  const stop = editor.subscribe(() => changes.push(editor.learnerSnapshot()))
  expect(actions.checkExercise("individual")).toBe(true)
  expect(answer({ response: "42" })).toBe(false)
  expect(actions.checkExercise("individual")).toBe(false)
  expect(actions.retryExercise()).toBe(true)
  stop()
  expect(changes).toEqual([
    {
      answers: { product: { type: "question", response: "41" } },
      feedbacks: {
        product: { type: "question", evaluation: { correct: false }, teacherComment: "" },
      },
      attempts: { product: 1 },
    },
    { answers: {}, feedbacks: {}, attempts: { product: 1 } },
  ])
  editor.setMode(EditorMode.ViewingFeedback)
  expect(answer({ response: "42" })).toBe(false)
  editor.setMode(EditorMode.Answering)
  answer({ response: "42" })
  actions.checkExercise("individual")
  const reopened = open(EditorMode.Answering, editor.learnerSnapshot())
  const restored = reopened.content.operations(reopened)
  expect(restored.feedback()?.evaluation).toEqual({ correct: true })
  expect(restored.attemptsRemaining()).toBe(0)
  expect(restored.retryExercise()).toBe(false)
  expect(restored.answerExercise({ response: "1" })).toBe(false)
  reopened.dispose()
  editor.dispose()
})

test("only explicit teacher evaluation counts, preserving comments", () => {
  const editor = open(EditorMode.Answering)
  const actions = editor.content.operations(editor)
  actions.answerExercise({ response: "42" })
  expect(actions.evaluate(true)).toBe(false)
  editor.setMode(EditorMode.GivingFeedback)
  actions.comment("Well explained")
  expect(actions.feedback()?.evaluation).toBeNull()
  expect(editor.attempts.snapshot()).toEqual({})
  expect(actions.evaluate()).toBe(true)
  expect(actions.feedback()).toEqual({
    type: "question",
    teacherComment: "Well explained",
    evaluation: { correct: true },
  })
  actions.comment("Good")
  editor.setMode(EditorMode.ViewingFeedback)
  expect(actions.comment("Overwritten")).toBe(false)
  expect(actions.retryExercise()).toBe(false)
  expect(editor.attempts.snapshot()).toEqual({ product: 1 })
  editor.dispose()
})

test("rejects learner data belonging to another exercise type", () => {
  const editor = open(EditorMode.Answering, {
    answers: { product: { type: "other" } },
    feedbacks: { product: { type: "other" } },
  })
  const actions = editor.content.operations(editor)
  expect(actions.answer).toThrow(TypeError)
  expect(actions.feedback).toThrow(TypeError)
  editor.dispose()
})

function open(
  mode: EditorMode,
  data: {
    answers: SnapshotOf<typeof answersSchema>
    feedbacks: SnapshotOf<typeof feedbacksSchema>
    attempts?: Readonly<Record<string, number>>
  } = { answers: {}, feedbacks: {} },
) {
  return new Editor({
    mode,
    schema: question,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content: product, ...data },
  })
}
