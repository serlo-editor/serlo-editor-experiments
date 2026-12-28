import { EditorMode } from "@editor/editor"
import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { inlineText } from "@editor/test-utils/inline-text"

import { arrangementAnswers, arrangementFeedbacks } from "../arrangement/responses.ts"
import { element as freeText } from "../free-text/FreeText.stories.tsx"
import { firstVideo } from "../interactive-video/story-fixture.ts"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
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
    { id: "two", text: inlineText("2"), correct: true },
    { id: "four", text: inlineText("4"), correct: false },
    { id: "seven", text: inlineText("7"), correct: true },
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
      { id: "four", text: inlineText("4"), correct: false, feedback: "" },
      { id: "five", text: inlineText("5"), correct: true, feedback: "" },
    ],
  } satisfies SnapshotOf<typeof SingleChoice>,
])
export const MixedFreeText = worksheetStory("mixed-free-text", [introduction, exercise, freeText])
export const MixedVideo = worksheetStory("mixed-video", [introduction, exercise, firstVideo])
export const Long = worksheetStory(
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
