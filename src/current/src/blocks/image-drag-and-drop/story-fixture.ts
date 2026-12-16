import type { SnapshotOf } from "@editor/schema"

import type { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"

export const imageExercise = {
  id: "image-exercise",
  type: "image-drag-and-drop",
  task: {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Welche Himmelskörper sind Planeten oder ein Stern? Ordne sie zu.",
          },
        ],
      },
    ],
  },
  image:
    "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Solar_system.jpg/960px-Solar_system.jpg",
  zonesVisible: true,
  zones: [
    {
      id: "planets",
      title: "Planeten",
      x: 12,
      y: 75,
      width: 30,
      height: 20,
      answers: [
        { id: "earth", text: "Erde" },
        { id: "jupiter", text: "Jupiter" },
      ],
    },
    {
      id: "star",
      title: "Stern",
      x: 53,
      y: 75,
      width: 35,
      height: 20,
      answers: [{ id: "sun", text: "Sonne" }],
    },
  ],
  distractors: [
    { id: "moon", text: "Mond" },
    { id: "pluto", text: "Pluto" },
  ],
} satisfies SnapshotOf<typeof ImageDragAndDrop>
