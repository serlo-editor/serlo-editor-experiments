import { EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"
import { imageExercise } from "./story-fixture.ts"

export const Authoring = createEditorStory({
  schema: SingleElement,
  answersSchema: record(ImageDragAndDrop.answer),
  feedbacksSchema: record(ImageDragAndDrop.feedback),
  initialSnapshot: {
    content: SingleElement.createSnapshot({
      policy: { type: "practice", retries: "unlimited" },
      element: imageExercise,
    }),
    answers: {},
    feedbacks: {},
    attempts: {},
  },
  mode: EditorMode.EditingContent,
})
