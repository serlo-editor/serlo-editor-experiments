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
  feedback: { fields: { comment: string() } },
  grade: (_unit, answer) =>
    answer.response.get() === "42" ? { type: "question", comment: "Correct" } : null,
  render: ({ unit, answer, feedback, mode }) => (
    <>
      {mode}: {unit.question.get()}
      {answer && ` Answer: ${answer.response.get()}`}
      {feedback && ` Feedback: ${feedback.comment.get()}`}
    </>
  ),
})
const product: SnapshotOf<typeof question> = { id: "product", type: "question", question: "6 × 7?" }
const otherAnswer = taggedObject({ type: "other", fields: { response: string() } })
const otherFeedback = taggedObject({ type: "other", fields: { comment: string() } })
const answersSchema = record(discriminatedUnion([question.answer, otherAnswer]))
const feedbacksSchema = record(discriminatedUnion([question.feedback, otherFeedback]))

test.each([
  [EditorMode.EditingContent, "editing-content: 6 × 7?"],
  [EditorMode.Answering, "answering: 6 × 7? Answer: 42"],
  [EditorMode.GivingFeedback, "giving-feedback: 6 × 7? Answer: 42 Feedback: Reviewed"],
  [EditorMode.ViewingFeedback, "viewing-feedback: 6 × 7? Answer: 42 Feedback: Reviewed"],
])("%s shows only the current exercise's permitted fields", (mode, expected) => {
  const { html } = renderExercise(mode, {
    answers: {
      sum: { type: "question", response: "12" },
      product: { type: "question", response: "42" },
    },
    feedbacks: {
      sum: { type: "question", comment: "Try again" },
      product: { type: "question", comment: "Reviewed" },
    },
  })

  expect(html).toBe(expected)
})

test("answering creates a missing answer but no feedback", () => {
  const { answers, feedbacks } = renderExercise(EditorMode.Answering)

  expect(answers).toEqual({ product: { type: "question", response: "" } })
  expect(feedbacks).toEqual({})
})

test("viewing feedback persists missing answers and feedback", () => {
  const { answers, feedbacks } = renderExercise(EditorMode.ViewingFeedback)

  expect(answers).toEqual({ product: { type: "question", response: "" } })
  expect(feedbacks).toEqual({ product: { type: "question", comment: "" } })
})

test.each([
  { response: "42", comment: "Correct" },
  { response: "41", comment: "" },
])("giving feedback for '$response' stores the grade or the default", ({ response, comment }) => {
  const { feedbacks } = renderExercise(EditorMode.GivingFeedback, {
    answers: { product: { type: "question", response } },
  })

  expect(feedbacks).toEqual({ product: { type: "question", comment } })
})

test("rejects an answer belonging to another exercise", () => {
  expect(() =>
    renderExercise(EditorMode.Answering, {
      answers: { product: { type: "other", response: "42" } },
    }),
  ).toThrow(Error)
})

test("rejects feedback belonging to another exercise", () => {
  expect(() =>
    renderExercise(EditorMode.ViewingFeedback, {
      feedbacks: { product: { type: "other", comment: "Incorrect" } },
    }),
  ).toThrow(Error)
})

function renderExercise(
  mode: EditorMode,
  {
    answers = {},
    feedbacks = {},
  }: {
    answers?: SnapshotOf<typeof answersSchema>
    feedbacks?: SnapshotOf<typeof feedbacksSchema>
  } = {},
) {
  const editor = new Editor({
    mode,
    schema: question,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content: product, answers, feedbacks, attempts: {} },
  })
  try {
    const html = renderToStaticMarkup(
      <EditorContext.Provider value={editor}>
        <BlockView value={editor.content} />
      </EditorContext.Provider>,
    )
    return { html, answers: editor.answers.snapshot(), feedbacks: editor.feedbacks.snapshot() }
  } finally {
    editor.dispose()
  }
}
