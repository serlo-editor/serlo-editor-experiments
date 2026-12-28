import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { inlineText } from "@editor/test-utils/inline-text"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { MultipleChoice } from "./MultipleChoice.tsx"

const element = {
  id: "primes",
  type: "multiple-choice",
  task: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Welche Zahlen sind Primzahlen?" }] },
    ],
  },
  options: [
    { id: "two", text: inlineText("2"), correct: true },
    { id: "four", text: inlineText("4"), correct: false },
    { id: "seven", text: inlineText("7"), correct: true },
    { id: "draft", text: inlineText(""), correct: false },
  ],
} satisfies SnapshotOf<typeof MultipleChoice>

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element,
})
const schemas = {
  schema: SingleElement,
  answersSchema: record(MultipleChoice.answer),
  feedbacksSchema: record(MultipleChoice.feedback),
}

export const Default = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
})
