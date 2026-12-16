import { EditorMode } from "@editor/editor"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { SingleElement } from "../single-element/SingleElement.tsx"
import { firstVideo } from "./story-fixture.ts"

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: 1 },
  element: firstVideo,
})
const schemas = {
  schema: SingleElement,
  answersSchema: arrangementAnswers,
  feedbacksSchema: arrangementFeedbacks,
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
export const GivingFeedback = createEditorStory({
  ...schemas,
  mode: EditorMode.GivingFeedback,
  initialSnapshot: {
    content,
    answers: { "video-one-free": { type: "free-text", value: "Ein neues Thema", submitted: true } },
    feedbacks: {},
    attempts: {},
  },
})
export const ViewingFeedback = createEditorStory({
  ...schemas,
  mode: EditorMode.ViewingFeedback,
  initialSnapshot: {
    content,
    answers: { "video-one-free": { type: "free-text", value: "Ein neues Thema", submitted: true } },
    feedbacks: {
      "video-one-free": {
        type: "free-text",
        comment: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Gut beobachtet!" }] }],
        },
      },
    },
    attempts: {},
  },
})
