import { expect, test } from "bun:test"

import { Editor, EditorMode, SerloEditor, standaloneExercise } from "@editor/editor"
import { discriminatedUnion, record, type SnapshotOf } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"
import { renderToStaticMarkup } from "react-dom/server"

import { MultipleChoice, SingleChoice } from "../choice/Choice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { Worksheet, worksheetConfig } from "./Worksheet.tsx"

const answers = record(discriminatedUnion([SingleChoice.answer, MultipleChoice.answer]))
const feedbacks = record(discriminatedUnion([SingleChoice.feedback, MultipleChoice.feedback]))

const content: SnapshotOf<typeof Worksheet> = {
  id: "sheet",
  type: "worksheet",
  maxAttempts: 2,
  items: [
    {
      id: "one",
      type: "single-choice",
      question: "2 + 2?",
      options: [
        { id: "four", text: "4", correct: true },
        { id: "five", text: "5", correct: false },
      ],
    },
    {
      id: "two",
      type: "multiple-choice",
      question: "Capital of Germany?",
      options: [
        { id: "berlin", text: "Berlin", correct: true },
        { id: "paris", text: "Paris", correct: false },
      ],
    },
    { id: "three", type: "text", content: RichTextBlock.defaultValue().content },
  ],
}

function open(store = new FlatDocumentStore()) {
  return new Editor({
    schema: Worksheet,
    worksheet: worksheetConfig,
    mode: EditorMode.Answering,
    store,
    answersSchema: answers,
    feedbacksSchema: feedbacks,
    initialSnapshot: { content, answers: {}, feedbacks: {} },
  })
}

test("one worksheet check grades all gradable items and uses one attempt", () => {
  const editor = open()
  editor.answers.set("one", { type: "single-choice", selected: { four: true } })
  expect(editor.canCheck).toBe(false)
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(0)

  editor.answers.set("two", { type: "multiple-choice", selected: { paris: true } })
  expect(editor.canCheck).toBe(true)
  editor.checkAnswers()
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(1)
  expect(() =>
    editor.answers.set("one", { type: "single-choice", selected: { five: true } }),
  ).toThrow(Error)
  expect(() =>
    editor.answers
      .getOrCreate("two", () => MultipleChoice.answer.defaultValue())
      .selected.set("berlin", true),
  ).toThrow(Error)
  expect(editor.evaluations.snapshot()).toEqual({
    one: { type: "single-choice", result: "correct", comment: "" },
    two: { type: "multiple-choice", result: "incorrect", comment: "" },
  })
  expect(renderToStaticMarkup(<SerloEditor editor={editor} />)).toContain("Try again")
  editor.retry()
  expect(editor.attemptsUsed).toBe(1)
  expect(editor.checked).toBe(false)
  expect(editor.answers.snapshot().one).toEqual({ type: "single-choice", selected: {} })
  editor.answers.set("one", { type: "single-choice", selected: { four: true } })
  editor.answers.set("two", { type: "multiple-choice", selected: { berlin: true } })
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(2)
  expect(editor.checked).toBe(true)
  expect(renderToStaticMarkup(<SerloEditor editor={editor} />)).not.toContain("Try again")
  editor.dispose()
})

test("permissions reject writes in wrong modes and teacher comments never check worksheet", () => {
  const editor = open()
  editor.setMode(EditorMode.GivingFeedback)
  expect(() => editor.answers.set("one", SingleChoice.answer.defaultValue())).toThrow(Error)
  expect(() => editor.content.maxAttempts.set("unlimited")).toThrow(Error)
  editor.feedbacks.set("one", { type: "single-choice", result: "", comment: "Review" })
  expect(editor.checked).toBe(false)
  expect(editor.attemptsUsed).toBe(0)
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(0)
  editor.setMode(EditorMode.ViewingFeedback)
  expect(() => editor.feedbacks.set("one", SingleChoice.feedback.defaultValue())).toThrow(Error)
  editor.dispose()
})

test("standalone exercise uses same one-item worksheet operation", () => {
  const unit = SingleChoice.createSnapshot({
    question: "2 + 2?",
    options: [
      { id: "four", text: "4", correct: true },
      { id: "five", text: "5", correct: false },
    ],
  })
  const editor = new Editor({
    schema: SingleChoice,
    worksheet: standaloneExercise(1),
    mode: EditorMode.Answering,
    answersSchema: answers,
    feedbacksSchema: feedbacks,
    initialSnapshot: { content: unit, answers: {}, feedbacks: {} },
  })
  editor.answers.set(unit.id, { type: "single-choice", selected: { four: true } })
  editor.checkAnswers()
  expect(editor.attemptsUsed).toBe(1)
  expect(editor.checked).toBe(true)
  editor.retry()
  expect(editor.checked).toBe(true)
  editor.dispose()
})

test("attempts and evaluations survive reopening same store", () => {
  const store = new FlatDocumentStore()
  const first = open(store)
  first.answers.set("one", { type: "single-choice", selected: { four: true } })
  first.answers.set("two", { type: "multiple-choice", selected: { berlin: true } })
  first.checkAnswers()
  first.dispose()

  const reopened = open(store)
  expect(reopened.attemptsUsed).toBe(1)
  expect(reopened.checked).toBe(true)
  expect(reopened.evaluations.snapshot().two).toEqual({
    type: "multiple-choice",
    result: "correct",
    comment: "",
  })
  reopened.dispose()
  store.dispose()
})
