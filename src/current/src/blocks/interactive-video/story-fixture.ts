import type { SnapshotOf } from "@editor/schema"

import { InteractiveVideo } from "./InteractiveVideo.tsx"

const videoSource =
  "https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm"

const prompt = (text: string) => ({
  type: "doc" as const,
  content: [{ type: "paragraph" as const, content: [{ type: "text" as const, text }] }],
})

export const firstVideo = {
  id: "video-one",
  type: "interactive-video",
  src: videoSource,
  marks: [
    {
      title: "Optionaler Halt",
      time: 1,
      autoOpen: true,
      required: false,
      child: {
        id: "video-one-optional",
        type: "single-choice",
        task: prompt("Wie viel ist 2 + 3?"),
        options: [
          { id: "optional-four", text: "4", correct: false },
          { id: "optional-five", text: "5", correct: true },
        ],
      },
    },
    {
      title: "Pflichtfrage",
      time: 3,
      autoOpen: true,
      required: true,
      child: {
        id: "video-one-required",
        type: "single-choice",
        task: prompt("Wie viel ist 3 + 4?"),
        options: [
          { id: "required-six", text: "6", correct: false },
          { id: "required-seven", text: "7", correct: true },
        ],
      },
    },
    {
      title: "Deine Gedanken",
      time: 5,
      autoOpen: false,
      required: true,
      child: {
        id: "video-one-free",
        type: "free-text",
        task: prompt("Was hast du gelernt?"),
        minLength: 3,
      },
    },
  ],
} satisfies SnapshotOf<typeof InteractiveVideo>

export const secondVideo = {
  id: "video-two",
  type: "interactive-video",
  src: videoSource,
  marks: [
    {
      title: "Zweites Video",
      time: 2,
      autoOpen: true,
      required: true,
      child: {
        id: "video-two-required",
        type: "single-choice",
        task: prompt("Was kommt nach 2?"),
        options: [
          { id: "second-two", text: "2", correct: false },
          { id: "second-three", text: "3", correct: true },
        ],
      },
    },
  ],
} satisfies SnapshotOf<typeof InteractiveVideo>
