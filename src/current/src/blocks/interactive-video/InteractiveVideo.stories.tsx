import { EditorMode } from "@editor/editor"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { SingleElement } from "../single-element/SingleElement.tsx"
import { firstVideo } from "./story-fixture.ts"

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element: firstVideo,
})
const schemas = {
  schema: SingleElement,
  answersSchema: arrangementAnswers,
  feedbacksSchema: arrangementFeedbacks,
}

export const Default = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
})
