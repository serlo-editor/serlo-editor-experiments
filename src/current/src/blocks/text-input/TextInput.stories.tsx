import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { TextInput } from "./TextInput.tsx"

const element = {
  id: "capital-answer",
  type: "text-input",
  task: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Wie heißt die Hauptstadt von Costa Rica?" }],
      },
    ],
  },
  answers: ["San José", "San Jose", ""],
} satisfies SnapshotOf<typeof TextInput>

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element,
})
const schemas = {
  schema: SingleElement,
  answersSchema: record(TextInput.answer),
  feedbacksSchema: record(TextInput.feedback),
}

export const Authoring = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
})

export const Answering = createEditorStory({
  ...schemas,
  mode: EditorMode.Answering,
  initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
})
