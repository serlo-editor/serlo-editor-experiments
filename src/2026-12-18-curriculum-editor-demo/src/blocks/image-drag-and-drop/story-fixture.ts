import type { SnapshotOf } from "@editor/schema"

import type { ImageDragAndDrop } from "./ImageDragAndDrop.tsx"

const solarSystem = `data:image/svg+xml,${encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="#101b35"/>
    <circle cx="140" cy="150" r="37" fill="#4da9ee"/>
    <path d="M120 120l20 8 12 20-18 17-28-10z M150 172l18-18 6 13-16 13z" fill="#78bd75"/>
    <circle cx="245" cy="150" r="53" fill="#d5a17b"/>
    <path d="M199 127q46 8 92 0 M194 145q50 12 102 1 M197 168q48 10 95 0" fill="none" stroke="#a9684e" stroke-width="8"/>
    <circle cx="450" cy="150" r="72" fill="#ffb936"/>
    <g fill="white" text-anchor="middle" font-family="sans-serif" font-size="20">
      <text x="140" y="235">Erde</text><text x="245" y="235">Jupiter</text><text x="450" y="250">Sonne</text>
    </g>
  </svg>`)}`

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
  image: solarSystem,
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
