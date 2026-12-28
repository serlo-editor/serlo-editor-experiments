import { expect, test } from "bun:test"

import { Editor, EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
import { mountEditorView } from "@editor/test-utils/mount-editor-view"

import { SingleChoice } from "./SingleChoice.tsx"

useTestDom()

test("learner radios omit draft options and save only the latest selection", () => {
  const content = SingleChoice.createSnapshot({
    task: SingleChoice.fields.task.defaultValue(),
    options: [
      { id: "four", text: inlineText("4"), correct: false, feedback: "" },
      { id: "five", text: inlineText("5"), correct: true, feedback: "" },
      { id: "draft", text: inlineText(" "), correct: false, feedback: "" },
    ],
  })
  const editor = new Editor({
    schema: SingleChoice,
    mode: EditorMode.Answering,
    answersSchema: record(SingleChoice.answer),
    initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
  })
  using page = mountEditorView(editor)

  expect([...page.host.querySelectorAll("input")].map((input) => input.value)).toEqual([
    "four",
    "five",
  ])
  page.click('[value="four"]')
  expect(editor.answers.get(content.id)?.snapshot()).toEqual({
    type: "single-choice",
    selected: "four",
  })
  page.click('[value="five"]')
  expect(editor.answers.get(content.id)?.snapshot()).toEqual({
    type: "single-choice",
    selected: "five",
  })
  expect(page.control<HTMLInputElement>('[value="four"]').checked).toBe(false)
})
