import type { SnapshotOf } from "@editor/schema"

import type { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"

export const imageExercise = {
  id: "image-exercise",
  type: "image-drag-and-drop",
  task: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "Ordne die Formen zu." }] }],
  },
  image: new URL("./fixture.svg", import.meta.url).href,
  zonesVisible: true,
  zones: [
    {
      id: "circle",
      title: "Kreis",
      x: 12,
      y: 18,
      width: 30,
      height: 45,
      answers: [
        { id: "orange", text: "Orange" },
        { id: "round", text: "Rund" },
      ],
    },
    {
      id: "square",
      title: "Quadrat",
      x: 53,
      y: 16,
      width: 35,
      height: 50,
      answers: [{ id: "green", text: "Grün" }],
    },
  ],
  distractors: [
    { id: "extra", text: "Eckig" },
    { id: "duplicate", text: "Orange" },
  ],
} satisfies SnapshotOf<typeof ImageDragAndDrop>
