import type { SnapshotOf } from "@editor/schema"

import type { DragAndDropBlanks } from "./DragAndDropBlanks.tsx"

export const duplicateLabels = {
  id: "drag-gaps",
  type: "drag-and-drop-blanks",
  content: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Ein " },
          { type: "text", text: "Hund", marks: [{ type: "gap", attrs: { id: "first" } }] },
          { type: "text", text: " trifft einen " },
          { type: "text", text: "Hund", marks: [{ type: "gap", attrs: { id: "second" } }] },
          { type: "text", text: "." },
        ],
      },
    ],
  },
  distractors: [
    { id: "distractor-one", text: "Katze" },
    { id: "distractor-duplicate", text: "Hund" },
  ],
} satisfies SnapshotOf<typeof DragAndDropBlanks>
