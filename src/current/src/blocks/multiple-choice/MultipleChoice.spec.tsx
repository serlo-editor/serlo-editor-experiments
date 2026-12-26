import { expect, expectTypeOf, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record, type SnapshotOf, type StoredValueOf } from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"
import { useTestDom } from "@editor/test-utils/dom"
import { inspectExercise } from "@editor/test-utils/inspect-exercise"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { MultipleChoice } from "./MultipleChoice.tsx"

const content = MultipleChoice.createSnapshot({
  task: MultipleChoice.fields.task.defaultValue(),
  options: [
    { id: "red", text: "Rot", correct: true },
    { id: "green", text: "Grün", correct: false },
    { id: "blue", text: "Blau", correct: true },
    { id: "draft", text: "  ", correct: true },
  ],
})
const answersSchema = record(MultipleChoice.answer)
const feedbacksSchema = record(MultipleChoice.feedback)

useTestDom()

type ChoiceFields = typeof MultipleChoice.fields
type ChoiceSnapshot = SnapshotOf<typeof MultipleChoice>

describeWithStores("multiple-choice persisted models", (getStore) => {
  test("round-trips saved content, answers and feedback with typed editing handles", () => {
    const saved = { ...content, id: "saved-choice" }
    const editor = new Editor({
      store: getStore(),
      schema: MultipleChoice,
      answersSchema,
      feedbacksSchema,
      initialSnapshot: { content: saved, answers: {}, feedbacks: {}, attempts: {} },
    })

    try {
      const unit = editor.content
      expectTypeOf<Pick<typeof unit, "id" | "type" | "task" | "options">>().toEqualTypeOf<{
        readonly id: string
        readonly type: "multiple-choice"
        readonly task: StoredValueOf<ChoiceFields["task"]>
        readonly options: StoredValueOf<ChoiceFields["options"]>
      }>()
      expectTypeOf<{ [Key in keyof ChoiceSnapshot]: ChoiceSnapshot[Key] }>().toEqualTypeOf<{
        readonly id: string
        readonly type: "multiple-choice"
        readonly task: SnapshotOf<ChoiceFields["task"]>
        readonly options: SnapshotOf<ChoiceFields["options"]>
      }>()
      expect(unit.snapshot()).toEqual(saved)
      unit.options.map((option) => {
        if (option.id.get() === "red") option.id.set("edited-red")
      })
      expect(unit.snapshot().options.map((option) => option.id)).toEqual([
        "edited-red",
        "green",
        "blue",
        "draft",
      ])

      const answer = {
        type: "multiple-choice",
        selected: ["edited-red", "blue"],
      } satisfies SnapshotOf<typeof MultipleChoice.answer>
      const feedback = {
        type: "multiple-choice",
        comment: MultipleChoice.feedback.defaultValue().comment,
      } satisfies SnapshotOf<typeof MultipleChoice.feedback>
      editor.answers.set(saved.id, answer)
      editor.feedbacks.set(saved.id, feedback)

      const result = MultipleChoice.inspect(unit, editor)
      if (result.kind !== "evaluable") throw new Error("Expected an evaluable answer")
      expect(result.evaluate().correct).toBe(true)
      const snapshot = editor.snapshot()
      expect(snapshot.answers).toEqual({ [saved.id]: answer })
      expect(snapshot.feedbacks).toEqual({ [saved.id]: feedback })
    } finally {
      editor.dispose()
    }
  })
})

test("checkbox input saves selected IDs, including when the last selection is cleared", () => {
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: MultipleChoice,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
  })
  const host = document.createElement("div")
  const root = createRoot(host)

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))

    expect([...host.querySelectorAll("fieldset label")].map((label) => label.textContent)).toEqual([
      "Rot",
      "Grün",
      "Blau",
    ])
    const checkbox = host.querySelector<HTMLInputElement>("input[type=checkbox]")
    if (!checkbox) throw new Error("Missing checkbox")
    flushSync(() => checkbox.click())
    expect(editor.snapshot().answers).toEqual({
      [content.id]: { type: "multiple-choice", selected: ["red"] },
    })
    flushSync(() => checkbox.click())
    expect(editor.snapshot().answers).toEqual({
      [content.id]: { type: "multiple-choice", selected: [] },
    })
  } finally {
    root.unmount()
    editor.dispose()
  }
})

test.each([
  {
    selected: ["blue", "red"],
    result: {
      kind: "evaluated",
      result: { correct: true, incorrectSelections: new Set<string>() },
    },
  },
  {
    selected: ["red"],
    result: {
      kind: "evaluated",
      result: { correct: false, incorrectSelections: new Set<string>() },
    },
  },
  {
    selected: ["red", "blue", "green"],
    result: {
      kind: "evaluated",
      result: { correct: false, incorrectSelections: new Set(["green"]) },
    },
  },
  { selected: ["draft", "deleted"], result: { kind: "noAnswer" } },
  { selected: [], result: { kind: "noAnswer" } },
])("evaluates the set of visible option IDs: $selected", ({ selected, result }) => {
  expect(inspectExercise(MultipleChoice, { unit: content, answer: { selected } })).toEqual(result)
})

test("checking an incorrect selection reveals feedback without changing the saved response", () => {
  const answers = {
    [content.id]: { type: "multiple-choice", selected: ["green"] },
  } satisfies SnapshotOf<typeof answersSchema>
  const editor = new Editor({
    mode: EditorMode.Answering,
    schema: SingleElement,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: {
      content: SingleElement.createSnapshot({
        policy: { type: "practice", retries: 0 },
        element: content,
      }),
      answers,
      feedbacks: {},
      attempts: {},
    },
  })
  const host = document.createElement("div")
  const root = createRoot(host)

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))
    expect(host.textContent).not.toContain("Falsch")

    const check = host.querySelector<HTMLButtonElement>("footer button")
    if (!check) throw new Error("Missing check button")
    flushSync(() => check.click())

    expect(host.textContent).toContain("Falsch")
    expect(host.textContent).toContain("🐸 Das stimmt leider noch nicht ganz.")
    expect(editor.snapshot().answers).toEqual(answers)
  } finally {
    root.unmount()
    editor.dispose()
  }
})
