import { EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"
import { imageExercise } from "./story-fixture.ts"

const options = {
  schema: SingleElement,
  answersSchema: record(ImageDragAndDrop.answer),
  feedbacksSchema: record(ImageDragAndDrop.feedback),
  initialSnapshot: {
    content: SingleElement.createSnapshot({
      policy: { type: "practice" as const, retries: 1 },
      element: imageExercise,
    }),
    answers: {},
    feedbacks: {},
    attempts: {},
  },
}
export const Authoring = createEditorStory({ ...options, mode: EditorMode.EditingContent })
export const Answering = createEditorStory({ ...options, mode: EditorMode.Answering })
