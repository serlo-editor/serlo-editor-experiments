import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { FreeText } from "./FreeText.tsx"

export const element = {
  id: "essay-answer",
  type: "free-text",
  task: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Was bedeutet Solidarität für dich?" }],
      },
    ],
  },
  minLength: 10,
} satisfies SnapshotOf<typeof FreeText>

const content = SingleElement.createSnapshot({ policy: { type: "practice", retries: 0 }, element })
const schemas = {
  schema: SingleElement,
  answersSchema: record(FreeText.answer),
  feedbacksSchema: record(FreeText.feedback),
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
    answers: {
      "essay-answer": {
        type: "free-text",
        value: "Gemeinsam füreinander einstehen.",
        submitted: true,
      },
    },
    feedbacks: {},
    attempts: {},
  },
})

export const ViewingFeedback = createEditorStory({
  ...schemas,
  mode: EditorMode.ViewingFeedback,
  initialSnapshot: {
    content,
    answers: {
      "essay-answer": {
        type: "free-text",
        value: "Gemeinsam füreinander einstehen.",
        submitted: true,
      },
    },
    feedbacks: {
      "essay-answer": {
        type: "free-text",
        comment: {
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Danke für deine Gedanken!" }] },
          ],
        },
      },
    },
    attempts: {},
  },
})
