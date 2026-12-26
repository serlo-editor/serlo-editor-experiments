import { expect, expectTypeOf, test } from "bun:test"

import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import {
  array,
  discriminatedUnion,
  openRoot,
  record,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"
import { useTestDom } from "@editor/test-utils/dom"
import { inspectExercise } from "@editor/test-utils/inspect-exercise"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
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

describeWithStores("multiple-choice live methods", (getStore) => {
  test("detached methods keep their own unit through interleaved edits and later binds", () => {
    const schema = array(discriminatedUnion([MultipleChoice, RichTextBlock]))
    const units = openRoot(getStore(), schema, [
      content,
      MultipleChoice.createSnapshot({
        task: content.task,
        options: [{ id: "yellow", text: "Gelb", correct: true }],
      }),
    ])
    const first = units.children()[0]
    if (first?.type !== "multiple-choice") throw new Error("Expected multiple choice")
    const firstOptions = first.visibleOptions
    const second = units.children()[1]
    if (second?.type !== "multiple-choice") throw new Error("Expected multiple choice")
    const secondOptions = second.visibleOptions

    expectTypeOf(first.definition).toEqualTypeOf<typeof MultipleChoice>()
    expectTypeOf(first.options).toEqualTypeOf<StoredValueOf<typeof MultipleChoice.fields.options>>()
    expectTypeOf(firstOptions()).toEqualTypeOf<
      SnapshotOf<typeof MultipleChoice.fields.options>[number][]
    >()
    expectTypeOf(first.snapshot()).not.toHaveProperty("visibleOptions")
    expect(first.definition).toBe(MultipleChoice)
    expect(firstOptions().map(({ id }) => id)).toEqual(["red", "green", "blue"])
    expect(secondOptions().map(({ id }) => id)).toEqual(["yellow"])

    first.options.insert(0, { id: "orange", text: "Orange", correct: false })
    second.options.insert(0, { id: "purple", text: "Lila", correct: false })
    first.options.remove(1)

    expect(secondOptions().map(({ id }) => id)).toEqual(["purple", "yellow"])
    expect(firstOptions().map(({ id }) => id)).toEqual(["orange", "green", "blue"])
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
    expect(editor.snapshot().feedbacks).toEqual({})
  } finally {
    root.unmount()
    editor.dispose()
  }
})
