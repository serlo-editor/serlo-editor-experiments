import { EditorMode } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { inlineText } from "@editor/test-utils/inline-text"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { SingleChoice } from "./SingleChoice.tsx"

const element = {
  id: "addition",
  type: "single-choice",
  task: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Wie viel ist 2 + 3?" }] }],
  },
  options: [
    { id: "four", text: inlineText("4"), correct: false, feedback: "" },
    { id: "five", text: inlineText("5"), correct: true, feedback: "" },
    { id: "draft", text: inlineText("  "), correct: false, feedback: "" },
  ],
} satisfies SnapshotOf<typeof SingleChoice>

const content = SingleElement.createSnapshot({
  policy: { type: "practice", retries: "unlimited" },
  element,
})
const schemas = {
  schema: SingleElement,
  answersSchema: record(SingleChoice.answer),
  feedbacksSchema: record(SingleChoice.feedback),
}
const initialSnapshot = { content, answers: {}, feedbacks: {}, attempts: {} }

export const Default = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot,
})

const formula = (latex: string) => ({
  type: "doc",
  content: [
    {
      type: "inlineBlock",
      content: [
        { type: "text", text: "Es gilt " },
        { type: "math", attrs: { latex, display: false } },
      ],
    },
  ],
})

export const Formulas = createEditorStory({
  ...schemas,
  mode: EditorMode.EditingContent,
  initialSnapshot: {
    ...initialSnapshot,
    content: SingleElement.createSnapshot({
      policy: { type: "practice", retries: "unlimited" },
      element: {
        ...element,
        options: [
          { id: "sum", text: formula("a + b = c"), correct: false, feedback: "" },
          { id: "squares", text: formula("a^2 + b^2 = c^2"), correct: true, feedback: "" },
          { id: "fraction", text: formula("\\frac{a}{b} = c"), correct: false, feedback: "" },
        ],
      },
    }),
  },
})
