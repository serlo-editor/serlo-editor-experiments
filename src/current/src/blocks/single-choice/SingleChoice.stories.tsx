import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { SingleChoice } from "./SingleChoice.tsx"

const element = {
  id: "addition",
  type: "single-choice",
  task: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Wie viel ist 2 + 3?" }] }],
  },
  options: [
    { id: "four", text: "4", correct: false },
    { id: "five", text: "5", correct: true },
    { id: "draft", text: "  ", correct: false },
  ],
} satisfies SnapshotOf<typeof SingleChoice>

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element,
})
const schemas = {
  schema: SingleElement,
  answersSchema: record(SingleChoice.answer),
  feedbacksSchema: record(SingleChoice.feedback),
}
const initialSnapshot = { content, answers: {}, feedbacks: {}, attempts: {} }

export const Authoring = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot,
})

export const Answering = createEditorStory({
  ...schemas,
  mode: EditorMode.Answering,
  initialSnapshot,
})
