import { EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { FillInTheBlank } from "./FillInTheBlank.tsx"
import { geography } from "./story-fixture.ts"

const schemas = {
  schema: SingleElement,
  answersSchema: record(FillInTheBlank.answer),
  feedbacksSchema: record(FillInTheBlank.feedback),
}
const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element: geography,
})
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
