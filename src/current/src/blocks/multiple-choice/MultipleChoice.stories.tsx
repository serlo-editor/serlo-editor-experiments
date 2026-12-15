import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { MultipleChoice } from "./MultipleChoice.tsx"

const element = {
  id: "primes",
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
    { id: "draft", text: "", correct: false },
  ],
} satisfies SnapshotOf<typeof MultipleChoice>

const content = SingleElement.createSnapshot({ policy: { type: "practice", retries: 1 }, element })
const schemas = {
  schema: SingleElement,
  answersSchema: record(MultipleChoice.answer),
  feedbacksSchema: record(MultipleChoice.feedback),
}

export const Authoring = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
})

export const ViewingFeedback = createEditorStory({
  ...schemas,
  mode: EditorMode.ViewingFeedback,
  initialSnapshot: {
    content,
    answers: { primes: { type: "multiple-choice", selected: ["two", "seven"] } },
    feedbacks: {
      primes: {
        type: "multiple-choice",
        comment: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Gut erkannt:", marks: [{ type: "bold" }] },
                { type: "text", text: " Auch 2 ist eine Primzahl." },
              ],
            },
          ],
        },
      },
    },
    attempts: {},
  },
})
