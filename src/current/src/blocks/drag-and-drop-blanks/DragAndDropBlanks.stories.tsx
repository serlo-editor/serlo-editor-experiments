import { EditorMode } from "@editor/editor"
import { record } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { DragAndDropBlanks } from "./DragAndDropBlanks.tsx"
import { duplicateLabels } from "./story-fixture.ts"

const options = {
  schema: SingleElement,
  answersSchema: record(DragAndDropBlanks.answer),
  feedbacksSchema: record(DragAndDropBlanks.feedback),
  initialSnapshot: {
    content: SingleElement.createSnapshot({
      policy: { type: "practice", retries: "unlimited" },
      element: duplicateLabels,
    }),
    answers: {},
    feedbacks: {},
    attempts: {},
  },
}

export const Authoring = createEditorStory({ ...options, mode: EditorMode.EditingContent })
export const Answering = createEditorStory({ ...options, mode: EditorMode.Answering })
