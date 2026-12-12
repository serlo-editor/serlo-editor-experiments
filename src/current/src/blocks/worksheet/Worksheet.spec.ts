import { expect, test } from "bun:test"

import { EditorMode } from "@editor/editor"
import { describeWithStores } from "@editor/test-utils"
import { useTestDom } from "@editor/test-utils/dom"

import { example } from "./example.ts"
import { checkWorksheet, copyBlock, createWorksheetEditor, type LearnerData } from "./Worksheet.tsx"

useTestDom()

describeWithStores("mixed worksheet", (getStore) => {
  test("collective checking traverses unmounted exercises, skips ineligible answers and never submits", () => {
    const submissions: LearnerData[] = []
    const editor = createWorksheetEditor({
      store: getStore(),
      content: example,
      mode: EditorMode.Answering,
      onSubmit: (data) => submissions.push(data),
      answers: {
        even: { type: "multiple-choice", selected: ["two"] },
        prime: { type: "multiple-choice", selected: ["seven", "five"] },
        gap: { type: "fill-in-the-gaps", values: { "gap:smallest": " 3 " } },
        reason: { type: "open-response", text: "1 hat nur einen Teiler." },
      },
    })
    const changes: unknown[] = []
    const stop = editor.subscribe(() => changes.push(editor.attempts.snapshot()))
    expect(checkWorksheet(editor, editor.content)).toBe(2)
    expect(checkWorksheet(editor, editor.content)).toBe(0)
    stop()
    expect(changes).toEqual([{ prime: 1, gap: 1 }])
    expect(editor.feedbacks.snapshot().prime?.evaluation).toEqual({ correct: true })
    expect(editor.feedbacks.snapshot().gap?.evaluation).toEqual({ correct: false })
    expect(submissions).toEqual([])

    const [even, , sum, gap, reason] = editor.content.children.children()
    if (
      even?.type !== "multiple-choice" ||
      sum?.type !== "single-choice" ||
      gap?.type !== "fill-in-the-gaps" ||
      reason?.type !== "open-response"
    )
      throw new Error("Missing exercise")
    const individual = even.operations(editor)
    expect(individual.checkExercise("individual")).toBe(true)
    expect(individual.feedback()?.evaluation).toEqual({ correct: false })
    expect(gap.operations(editor).retryExercise()).toBe(true)
    gap.operations(editor).answerExercise({ values: { "gap:smallest": " 2 " } })
    sum.operations(editor).answerExercise({ selected: ["b"] })
    expect(checkWorksheet(editor, editor.content)).toBe(2)
    expect(gap.operations(editor).feedback()?.evaluation).toEqual({ correct: true })
    expect(gap.operations(editor).canRetry()).toBe(false)
    expect(sum.operations(editor).feedback()?.evaluation).toEqual({ correct: true })
    editor.requestSubmission?.()
    expect(submissions).toEqual([editor.learnerSnapshot()])
    expect(submissions[0]?.attempts).toEqual({ even: 1, prime: 1, gap: 2, sum: 1 })
    expect(submissions[0]?.feedbacks.reason).toBeUndefined()
    expect(editor.mode).toBe(EditorMode.Answering)
    editor.setMode(EditorMode.GivingFeedback)
    const review = reason.operations(editor)
    expect(review.comment("Gut erklärt.")).toBe(true)
    expect(review.evaluate()).toBe(false)
    expect(review.evaluate(true)).toBe(true)
    expect(review.feedback()?.teacherComment).toBe("Gut erklärt.")
    expect(editor.attempts.snapshot().reason).toBe(1)
    editor.requestSubmission?.()
    expect(submissions).toHaveLength(1)
    editor.dispose()
  })
})

test("defaults change live, whole overrides survive and unsupported checking falls back to collection", () => {
  const editor = createWorksheetEditor({ content: example, mode: EditorMode.Answering })
  const [even, prime, , , reason] = editor.content.children.children()
  if (
    even?.type !== "multiple-choice" ||
    prime?.type !== "multiple-choice" ||
    reason?.type !== "open-response"
  )
    throw new Error("Missing exercise")
  const custom = even.operations(editor)
  const inherited = prime.operations(editor)
  const open = reason.operations(editor)
  reason.interaction.set(null)
  expect(open.interaction()).toEqual({ type: "collect-only" })
  open.answerExercise({ text: "Test" })
  inherited.answerExercise({ selected: ["five"] })
  editor.content.defaultInteraction.set({ type: "teacher-feedback" })
  expect(custom.interaction()).toEqual({ type: "individual", maxAttempts: 2 })
  expect(inherited.interaction()).toEqual({ type: "teacher-feedback" })
  expect(open.interaction()).toEqual({ type: "teacher-feedback" })
  expect(checkWorksheet(editor, editor.content)).toBe(0)
  editor.content.defaultInteraction.set({ type: "collective", maxAttempts: 1 })
  expect(checkWorksheet(editor, editor.content)).toBe(1)
  expect(inherited.canRetry()).toBe(false)
  expect(editor.attempts.snapshot()).toEqual({ prime: 1 })
  editor.dispose()
})

test("duplicating an exercise copies settings, not identities or learner state", () => {
  const editor = createWorksheetEditor({ content: example, mode: EditorMode.Answering })
  const [original] = editor.content.children.children()
  if (original?.type !== "multiple-choice") throw new Error("Missing choice")
  original.operations(editor).answerExercise({ selected: ["three"] })
  original.operations(editor).checkExercise("individual")
  editor.content.children.insert(1, copyBlock(original.snapshot()))
  const copy = editor.content.children.children()[1]
  if (copy?.type !== "multiple-choice") throw new Error("Missing copy")
  expect(copy.id).not.toBe(original.id)
  expect(copy.options.children()[0]?.id.get()).not.toBe(original.options.children()[0]?.id.get())
  expect(copy.interaction.get()).toEqual(original.interaction.get())
  expect(copy.operations(editor).answer()).toBeUndefined()
  expect(copy.operations(editor).feedback()).toBeUndefined()
  expect(copy.operations(editor).attemptsRemaining()).toBe(2)
  editor.dispose()
})
