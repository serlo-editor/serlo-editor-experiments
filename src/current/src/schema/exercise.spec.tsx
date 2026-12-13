import { expect, test } from "bun:test"

import { Editor, EditorContext, EditorMode, standaloneExercise } from "@editor/editor"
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
  hasAnswer: (answer) => answer.response.get().trim().length > 0,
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

test("viewing feedback leaves missing answers and feedback empty", () => {
  const { answers, feedbacks, html } = renderExercise(EditorMode.ViewingFeedback)
  expect(answers).toEqual({})
  expect(feedbacks).toEqual({})
  expect(html).toBe("viewing-feedback: 6 × 7?")
})

test.each(["42", "41"])(
  "giving feedback for '$response' does not automatically grade",
  (response) => {
    const { feedbacks } = renderExercise(EditorMode.GivingFeedback, {
      answers: { product: { type: "question", response } },
    })

    expect(feedbacks).toEqual({ product: { type: "question", comment: "" } })
  },
)

test("exercise without grade has no checking action", () => {
  const openResponse = exercise({
    unit: { type: "open", fields: { prompt: string() } },
    answer: { fields: { response: string() } },
    feedback: { fields: { comment: string() } },
    hasAnswer: (answer) => answer.response.get().length > 0,
    render: ({ answer }) => answer?.response.get(),
  })
  const editor = new Editor({
    schema: openResponse,
    worksheet: standaloneExercise(2),
    mode: EditorMode.Answering,
    answersSchema: record(openResponse.answer),
    feedbacksSchema: record(openResponse.feedback),
    initialSnapshot: { content: openResponse.defaultValue(), answers: {}, feedbacks: {} },
  })
  expect(editor.checkingEnabled).toBe(false)
  editor.answers.set(editor.content.id, { type: "open", response: "My explanation" })
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(0)
  expect(editor.answers.snapshot()[editor.content.id]).toEqual({
    type: "open",
    response: "My explanation",
  })
  editor.dispose()
})

test("failed grading leaves worksheet count and evaluations unchanged", () => {
  const editor = new Editor({
    schema: question,
    mode: EditorMode.Answering,
    worksheet: standaloneExercise(2),
    answersSchema,
    feedbacksSchema,
    initialSnapshot: {
      content: product,
      answers: { product: { type: "question", response: "41" } },
      feedbacks: {},
    },
  })
  expect(() => editor.checkAnswers()).toThrow(Error)
  expect(editor.attemptsUsed).toBe(0)
  expect(editor.evaluations.snapshot()).toEqual({})
  expect(editor.answers.snapshot().product).toEqual({ type: "question", response: "41" })
  editor.dispose()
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
    initialSnapshot: { content: product, answers, feedbacks },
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
