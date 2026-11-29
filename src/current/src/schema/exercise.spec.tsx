import { expect, test } from "bun:test"

import { describeWithStores } from "@editor/test-utils"
import { openWorksheet, WorksheetContext, WorksheetMode, type Worksheet } from "@editor/worksheet"
import { renderToStaticMarkup } from "react-dom/server"

import { BlockView } from "./block-view.ts"
import { discriminatedUnion } from "./discriminated-union.ts"
import { exercise } from "./exercise.tsx"
import { string } from "./primitives.ts"
import { record } from "./record.ts"
import { taggedObject } from "./tagged-object.ts"
import type { SnapshotOf, StoredValueOf } from "./types.ts"

describeWithStores("exercise renderer", (getStore) => {
  const schema = exercise({
    unit: { type: "question", fields: { question: string() } },
    answer: { fields: { response: string() } },
    feedback: { fields: { comment: string() } },
    grade: (_unit, answer) =>
      answer.response.get() === "42" ? { type: "question", comment: "Correct" } : null,
    render: ({ unit, answer, feedback, mode }) => (
      <p>{`${unit.question.get()} / ${answer?.response.get() ?? ""} / ${feedback?.comment.get() ?? ""} / ${mode} / ${unit.id}`}</p>
    ),
  })
  const otherAnswer = taggedObject({ type: "other", fields: { response: string() } })
  const otherFeedback = taggedObject({ type: "other", fields: { comment: string() } })
  const answersSchema = record(discriminatedUnion([schema.answer, otherAnswer]))
  const feedbacksSchema = record(discriminatedUnion([schema.feedback, otherFeedback]))

  type ExerciseWorksheet = Worksheet<
    StoredValueOf<typeof schema>,
    StoredValueOf<typeof answersSchema>,
    StoredValueOf<typeof feedbacksSchema>
  >
  type ExerciseOptions = {
    mode?: WorksheetMode
    answers?: Record<string, SnapshotOf<typeof schema.answer> | SnapshotOf<typeof otherAnswer>>
    feedbacks?: Record<
      string,
      SnapshotOf<typeof schema.feedback> | SnapshotOf<typeof otherFeedback>
    >
  }

  function openExercise({
    mode = WorksheetMode.ViewingFeedback,
    answers = {},
    feedbacks = {},
  }: ExerciseOptions = {}): ExerciseWorksheet {
    const unit = { ...schema.createSnapshot({ question: "What?" }), id: "task" }
    return openWorksheet({
      mode,
      createStore: getStore,
      contentSchema: schema,
      answersSchema,
      feedbacksSchema,
      initialSnapshot: { content: unit, answers, feedbacks },
    })
  }

  function view(worksheet: ExerciseWorksheet) {
    return (
      <WorksheetContext.Provider value={worksheet}>
        <BlockView value={worksheet.content} />
      </WorksheetContext.Provider>
    )
  }

  function renderExercise(options: ExerciseOptions = {}) {
    return renderToStaticMarkup(view(openExercise(options)))
  }

  test("editing content hides stored answer and feedback", () => {
    expect(
      renderExercise({
        mode: WorksheetMode.EditingContent,
        answers: { task: { type: "question", response: "42" } },
        feedbacks: { task: { type: "question", comment: "Correct" } },
      }),
    ).toBe("<p>What? /  /  / editing-content / task</p>")
  })

  test("answering exposes an answer and hides feedback", () => {
    expect(
      renderExercise({
        mode: WorksheetMode.Answering,
        answers: { task: { type: "question", response: "42" } },
        feedbacks: { task: { type: "question", comment: "Correct" } },
      }),
    ).toBe("<p>What? / 42 /  / answering / task</p>")
  })

  test("answering creates a missing answer for this exercise", () => {
    const worksheet = openExercise({ mode: WorksheetMode.Answering })

    renderToStaticMarkup(view(worksheet))

    expect(worksheet.answers.snapshot()).toEqual({ task: { type: "question", response: "" } })
  })

  test.each([
    [WorksheetMode.GivingFeedback, "<p>What? / 42 / Reviewed / giving-feedback / task</p>"],
    [WorksheetMode.ViewingFeedback, "<p>What? / 42 / Reviewed / viewing-feedback / task</p>"],
  ])("%s renders the supplied answer and feedback", (mode, expected) => {
    expect(
      renderExercise({
        mode,
        answers: { task: { type: "question", response: "42" } },
        feedbacks: { task: { type: "question", comment: "Reviewed" } },
      }),
    ).toBe(expected)
  })

  test("viewing feedback persists missing answers and feedback", () => {
    const worksheet = openExercise({ mode: WorksheetMode.ViewingFeedback })

    renderToStaticMarkup(view(worksheet))

    expect(worksheet.answers.snapshot()).toEqual({ task: { type: "question", response: "" } })
    expect(worksheet.feedbacks.snapshot()).toEqual({ task: { type: "question", comment: "" } })
    worksheet.dispose()
  })

  test("giving feedback creates a graded result from the answer", () => {
    const worksheet = openExercise({
      mode: WorksheetMode.GivingFeedback,
      answers: { task: { type: "question", response: "42" } },
    })

    renderToStaticMarkup(view(worksheet))

    expect(worksheet.feedbacks.snapshot()).toEqual({
      task: { type: "question", comment: "Correct" },
    })
  })

  test("giving feedback uses schema defaults when grading returns no result", () => {
    const worksheet = openExercise({
      mode: WorksheetMode.GivingFeedback,
      answers: { task: { type: "question", response: "Other" } },
    })

    renderToStaticMarkup(view(worksheet))

    expect(worksheet.feedbacks.snapshot()).toEqual({ task: { type: "question", comment: "" } })
  })

  test("rejects an answer belonging to another exercise", () => {
    expect(() => renderExercise({ answers: { task: { type: "other", response: "42" } } })).toThrow(
      Error,
    )
  })

  test("rejects feedback belonging to another exercise", () => {
    expect(() =>
      renderExercise({
        answers: { task: { type: "question", response: "42" } },
        feedbacks: { task: { type: "other", comment: "Incorrect" } },
      }),
    ).toThrow(Error)
  })
})
