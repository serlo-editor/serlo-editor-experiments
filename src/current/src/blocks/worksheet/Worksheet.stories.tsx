import { EditorMode } from "@editor/editor"
import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { duplicateLabels } from "../drag-and-drop-blanks/story-fixture.ts"
import { geography } from "../fill-in-the-blank/story-fixture.ts"
import { element as freeText } from "../free-text/FreeText.stories.tsx"
import { imageExercise } from "../image-drag-and-drop/story-fixture.ts"
import { firstVideo, secondVideo } from "../interactive-video/story-fixture.ts"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { element as textInput } from "../text-input/TextInput.stories.tsx"
import { Worksheet } from "./Worksheet.tsx"

const introduction = {
  id: "prime-introduction",
  type: "text",
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Eine Primzahl hat genau zwei positive Teiler." }],
      },
    ],
  },
} satisfies SnapshotOf<typeof RichTextBlock>

const exercise = {
  id: "prime-exercise",
  type: "multiple-choice",
  task: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Welche Zahlen sind Primzahlen?" }] },
    ],
  },
  options: [
    { id: "two", text: "2", correct: true },
    { id: "four", text: "4", correct: false },
    { id: "seven", text: "7", correct: true },
  ],
} satisfies SnapshotOf<typeof MultipleChoice>

export const TextOnly = worksheetStory("text-only", [introduction], EditorMode.Answering, {
  type: "practice",
  retries: 3,
})
export const OneExercise = worksheetStory("one-exercise", [exercise], EditorMode.Answering, {
  type: "practice",
  retries: 1,
})
export const Mixed = worksheetStory("mixed", [introduction, exercise])
export const MixedChoices = worksheetStory("mixed-choices", [
  introduction,
  exercise,
  {
    id: "addition",
    type: "single-choice",
    task: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Wie viel ist 2 + 3?" }] }],
    },
    options: [
      { id: "four", text: "4", correct: false },
      { id: "five", text: "5", correct: true },
    ],
  } satisfies SnapshotOf<typeof SingleChoice>,
])
export const MixedGaps = worksheetStory("mixed-gaps", [introduction, exercise, geography])
export const MixedDragGaps = worksheetStory("mixed-drag-gaps", [
  introduction,
  exercise,
  duplicateLabels,
])
export const MixedImage = worksheetStory("mixed-image", [introduction, exercise, imageExercise])
export const ImageAuthoring = worksheetStory(
  "image-authoring",
  [introduction, imageExercise],
  EditorMode.EditingContent,
)
export const DragGapsAuthoring = worksheetStory(
  "drag-gaps-authoring",
  [introduction, duplicateLabels],
  EditorMode.EditingContent,
)
export const MixedTextInput = worksheetStory("mixed-text-input", [
  introduction,
  exercise,
  textInput,
])
export const MixedFreeText = worksheetStory("mixed-free-text", [introduction, exercise, freeText])
export const MixedVideo = worksheetStory("mixed-video", [introduction, exercise, firstVideo])
export const MultipleVideos = worksheetStory("multiple-videos", [firstVideo, secondVideo])
export const VideoAuthoring = worksheetStory(
  "video-authoring",
  [introduction, firstVideo],
  EditorMode.EditingContent,
)
export const FreeTextAuthoring = worksheetStory(
  "free-text-authoring",
  [introduction, freeText],
  EditorMode.EditingContent,
)
export const TextInputAuthoring = worksheetStory(
  "text-input-authoring",
  [introduction, textInput],
  EditorMode.EditingContent,
)
export const Authoring = worksheetStory(
  "authoring",
  [introduction, exercise],
  EditorMode.EditingContent,
)

export const LongAuthoring = worksheetStory(
  "long-authoring",
  Array.from({ length: 12 }, (_, index) => ({ ...introduction, id: `text-${index}` })),
  EditorMode.EditingContent,
)

function worksheetStory(
  id: string,
  items: SnapshotOf<typeof Worksheet>["items"],
  mode: EditorMode = EditorMode.Answering,
  policy = Worksheet.fields.policy.defaultValue(),
) {
  return createEditorStory({
    schema: Worksheet,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    mode,
    initialSnapshot: {
      content: { id, type: "worksheet", policy, items },
      answers: {},
      feedbacks: {},
      attempts: {},
    },
  })
}
