import { expect, expectTypeOf, test } from "bun:test"

import { Editor, EditorContext, EditorMode } from "@editor/editor"
import { describeWithStores } from "@editor/test-utils"
import { useTestDom } from "@editor/test-utils/dom"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"

import {
  BlockView,
  array,
  block,
  discriminatedUnion,
  exercise,
  isStoredExercise,
  openRoot,
  record,
  string,
  type SnapshotOf,
  type StoredValueOf,
} from "./index.ts"

const question = exercise({
  unit: { type: "question", fields: { question: string(), solution: string() } },
  answer: { fields: { response: string() } },
  feedback: { fields: { comment: string() } },
  hasAnswer: (_unit, answer) => answer.response.trim() !== "",
  prepareEvaluation: (unit, answer) => {
    if (answer.response.trim().length !== unit.solution.length) return undefined
    return () => (answer.response === unit.solution ? "Correct" : "Incorrect")
  },
  render: ({ unit, answer, feedback, automaticFeedback, setAnswer, setFeedback, mode }) => (
    <>
      {mode}: {unit.question.get()}
      {answer && ` Answer: ${answer.response}`}
      {feedback && ` Feedback: ${feedback.comment.get()}`}
      {automaticFeedback && ` Automatic: ${automaticFeedback}`}
      {setAnswer && <button onClick={() => setAnswer({ response: " " })}>Edit answer</button>}
      {setFeedback && (
        <button onClick={() => setFeedback({ comment: "Reviewed" })}>Edit feedback</button>
      )}
    </>
  ),
})
const openQuestion = exercise({
  unit: { type: "open-question", fields: {} },
  answer: { fields: { response: string() } },
  feedback: { fields: { comment: string() } },
  hasAnswer: (_unit, answer) => answer.response.trim() !== "",
  render: ({ answer, automaticFeedback }) => <>{automaticFeedback ?? answer?.response}</>,
})
const product: SnapshotOf<typeof question> = {
  id: "product",
  type: "question",
  question: "6 × 7?",
  solution: "42",
}
const answersSchema = record(discriminatedUnion([question.answer, openQuestion.answer]))
const feedbacksSchema = record(discriminatedUnion([question.feedback, openQuestion.feedback]))
const submittedAnswer = { product: { type: "question", response: "42" } } satisfies SnapshotOf<
  typeof answersSchema
>
const teacherFeedback = { product: { type: "question", comment: "Reviewed" } } satisfies SnapshotOf<
  typeof feedbacksSchema
>

useTestDom()

describeWithStores("stored exercise definitions", (getStore) => {
  test("direct binding keeps the exercise definition", () => {
    const value = openRoot(getStore(), question, product)

    expect(value.definition).toBe(question)
    expectTypeOf<StoredValueOf<typeof question>["definition"]>().toEqualTypeOf<typeof question>()
  })
})

describeWithStores("isStoredExercise", (getStore) => {
  test("identifies exercises among stored blocks", () => {
    const text = block({ type: "text", fields: {}, render: () => null })
    const schema = array(discriminatedUnion([question, openQuestion, text]))
    const values = openRoot(getStore(), schema, [
      product,
      { id: "open", type: "open-question" },
      { id: "text", type: "text" },
    ])

    expect(values.map(isStoredExercise)).toEqual([true, true, false])
  })
})

test.each(Object.values(EditorMode))("rendering in %s does not create learner records", (mode) => {
  const { snapshot } = renderExercise(mode)

  expect(snapshot).toEqual({ content: product, answers: {}, feedbacks: {}, attempts: {} })
})

test.each([
  { mode: EditorMode.EditingContent, expected: "editing-content: 6 × 7?" },
  {
    mode: EditorMode.Answering,
    expected: "answering: 6 × 7? Answer: 42<button>Edit answer</button>",
  },
  {
    mode: EditorMode.GivingFeedback,
    expected:
      "giving-feedback: 6 × 7? Answer: 42 Feedback: Reviewed Automatic: Correct<button>Edit feedback</button>",
  },
  {
    mode: EditorMode.ViewingFeedback,
    expected: "viewing-feedback: 6 × 7? Answer: 42 Feedback: Reviewed Automatic: Correct",
  },
])("$mode shows only its permitted data and edits", ({ mode, expected }) => {
  const { html } = renderExercise(mode, { answers: submittedAnswer, feedbacks: teacherFeedback })

  expect(html).toBe(expected)
})

test("learner input is saved even before it counts as an answer", () => {
  const editor = createEditor(EditorMode.Answering)

  try {
    clickExerciseButton(editor, "Edit answer")

    expect(question.inspect(editor.content, editor)).toEqual({ kind: "noAnswer" })
    expect(editor.snapshot()).toEqual({
      content: product,
      answers: { product: { type: "question", response: " " } },
      feedbacks: {},
      attempts: {},
    })
  } finally {
    editor.dispose()
  }
})

test("teacher input stores only teacher feedback, not the automatic result", () => {
  const editor = createEditor(EditorMode.GivingFeedback, { answers: submittedAnswer })

  try {
    clickExerciseButton(editor, "Edit feedback")

    expect(editor.snapshot()).toEqual({
      content: product,
      answers: submittedAnswer,
      feedbacks: teacherFeedback,
      attempts: {},
    })
  } finally {
    editor.dispose()
  }
})

test("learner review shows derived feedback without exposing edits or saving the result", () => {
  const { html, snapshot } = renderExercise(
    EditorMode.Answering,
    { answers: submittedAnswer },
    true,
  )

  expect(html).toBe("answering: 6 × 7? Answer: 42 Automatic: Correct")
  expect(snapshot).toEqual({
    content: product,
    answers: submittedAnswer,
    feedbacks: {},
    attempts: {},
  })
})

test("an incomplete answer gets no automatic feedback", () => {
  const { html } = renderExercise(EditorMode.ViewingFeedback, {
    answers: { product: { type: "question", response: "4" } },
  })

  expect(html).toBe("viewing-feedback: 6 × 7? Answer: 4")
})

test("a meaningful answer without an evaluator has no automatic result", () => {
  const editor = new Editor({
    mode: EditorMode.ViewingFeedback,
    schema: openQuestion,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: {
      content: { id: "open", type: "open-question" },
      answers: { open: { type: "open-question", response: "My explanation" } },
      feedbacks: {},
      attempts: {},
    },
  })

  try {
    expect(
      renderToStaticMarkup(
        <EditorContext.Provider value={editor}>
          <BlockView value={editor.content} />
        </EditorContext.Provider>,
      ),
    ).toBe("My explanation")
  } finally {
    editor.dispose()
  }
})

test.each([
  {
    label: "missing",
    answers: { sum: { type: "question", response: "12" } } satisfies SnapshotOf<
      typeof answersSchema
    >,
    kind: "noAnswer",
    result: undefined,
  },
  {
    label: "incomplete",
    answers: { product: { type: "question", response: "4" } } satisfies SnapshotOf<
      typeof answersSchema
    >,
    kind: "answeredWithoutEvaluation",
    result: undefined,
  },
  { label: "ready", answers: submittedAnswer, kind: "evaluable", result: "Correct" },
])(
  "inspects the response by definition and stable ID without mounting ($label)",
  ({ answers, kind, result }) => {
    const editor = createEditor(EditorMode.EditingContent, { answers })

    try {
      const response = question.inspect(editor.content, editor)

      expect(response.kind).toBe(kind)
      expect(response.kind === "evaluable" ? response.evaluate() : undefined).toBe(result)
    } finally {
      editor.dispose()
    }
  },
)

test("rejects an answer belonging to another exercise", () => {
  expect(() =>
    renderExercise(EditorMode.Answering, {
      answers: { product: { type: "open-question", response: "42" } },
    }),
  ).toThrow(Error)
})

test("rejects feedback belonging to another exercise", () => {
  expect(() =>
    renderExercise(EditorMode.ViewingFeedback, {
      feedbacks: { product: { type: "open-question", comment: "Incorrect" } },
    }),
  ).toThrow(Error)
})

function renderExercise(
  mode: EditorMode,
  records?: Parameters<typeof createEditor>[1],
  review = false,
) {
  const editor = createEditor(mode, records)
  try {
    const html = renderToStaticMarkup(
      <EditorContext.Provider value={editor}>
        {review ? (
          <question.render value={editor.content} review />
        ) : (
          <BlockView value={editor.content} />
        )}
      </EditorContext.Provider>,
    )
    return { html, snapshot: editor.snapshot() }
  } finally {
    editor.dispose()
  }
}

function clickExerciseButton(editor: ReturnType<typeof createEditor>, label: string) {
  const host = document.createElement("div")
  const root = createRoot(host)
  try {
    flushSync(() =>
      root.render(
        <EditorContext.Provider value={editor}>
          <BlockView value={editor.content} />
        </EditorContext.Provider>,
      ),
    )
    const button = Array.from(host.querySelectorAll("button")).find(
      (button) => button.textContent === label,
    )
    if (!button) throw new Error(`Missing button: ${label}`)
    button.click()
  } finally {
    root.unmount()
  }
}

function createEditor(
  mode: EditorMode,
  {
    answers = {},
    feedbacks = {},
  }: {
    answers?: SnapshotOf<typeof answersSchema>
    feedbacks?: SnapshotOf<typeof feedbacksSchema>
  } = {},
) {
  return new Editor({
    mode,
    schema: question,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content: product, answers, feedbacks, attempts: {} },
  })
}
