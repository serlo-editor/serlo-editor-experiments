import { expect, test } from "bun:test"

import { Editor, EditorContext, EditorMode, SerloEditor } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"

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

test("checkbox input saves selected IDs, including when the last selection is cleared", () => {
  const editor = createEditor()
  const host = document.createElement("div")
  const root = createRoot(host)

  try {
    flushSync(() => root.render(<SerloEditor editor={editor} />))
    expect(editor.snapshot().answers).toEqual({})
    expect(MultipleChoice.inspect(editor.content, editor)).toEqual({ hasAnswer: false })

    const checkbox = host.querySelector<HTMLInputElement>("input[type=checkbox]")
    if (!checkbox) throw new Error("Missing checkbox")
    flushSync(() => checkbox.click())
    expect(editor.snapshot().answers).toEqual({
      [content.id]: { type: "multiple-choice", selected: ["red"] },
    })
    expect(MultipleChoice.inspect(editor.content, editor)).toEqual({
      hasAnswer: true,
      evaluate: expect.any(Function),
    })

    flushSync(() => checkbox.click())
    expect(editor.snapshot()).toEqual({
      content,
      answers: { [content.id]: { type: "multiple-choice", selected: [] } },
      feedbacks: {},
      attempts: {},
    })
    expect(MultipleChoice.inspect(editor.content, editor)).toEqual({ hasAnswer: false })
  } finally {
    root.unmount()
    editor.dispose()
  }
})

test.each([
  { selected: ["blue", "red"], correct: true },
  { selected: ["red"], correct: false },
  { selected: ["red", "blue", "green"], correct: false },
  { selected: ["draft", "deleted"], correct: undefined },
])("evaluates the set of visible option IDs: $selected", ({ selected, correct }) => {
  const editor = createEditor({ answers: { [content.id]: { type: "multiple-choice", selected } } })
  try {
    const response = MultipleChoice.inspect(editor.content, editor)
    expect(response.hasAnswer ? response.evaluate?.().correct : undefined).toBe(correct)
  } finally {
    editor.dispose()
  }
})

test("answering hides correctness until review, without changing the saved response", () => {
  const answers = {
    [content.id]: { type: "multiple-choice", selected: ["green"] },
  } satisfies SnapshotOf<typeof answersSchema>
  const editor = createEditor({ answers })
  function render(review: boolean) {
    return renderToStaticMarkup(
      <EditorContext.Provider value={editor}>
        <MultipleChoice.render value={editor.content} review={review} />
      </EditorContext.Provider>,
    )
  }
  try {
    expect(render(false)).not.toContain("Falsch")
    expect(render(true)).toContain("Falsch")
    expect(render(true)).toContain("Deine Auswahl ist noch nicht ganz richtig.")
    expect(editor.snapshot()).toEqual({ content, answers, feedbacks: {}, attempts: {} })
  } finally {
    editor.dispose()
  }
})

function createEditor({ answers = {} }: { answers?: SnapshotOf<typeof answersSchema> } = {}) {
  return new Editor({
    mode: EditorMode.Answering,
    schema: MultipleChoice,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers, feedbacks: {}, attempts: {} },
  })
}
