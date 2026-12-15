import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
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
    answersSchema: record(MultipleChoice.answer),
    feedbacksSchema: record(MultipleChoice.feedback),
    mode,
    initialSnapshot: {
      content: { id, type: "worksheet", policy, items },
      answers: {},
      feedbacks: {},
      attempts: {},
    },
  })
}
