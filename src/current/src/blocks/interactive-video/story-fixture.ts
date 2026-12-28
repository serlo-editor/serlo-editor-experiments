import type { SnapshotOf } from "@editor/schema"
import { inlineText } from "@editor/test-utils/inline-text"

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
          { id: "optional-four", text: inlineText("4"), correct: false, feedback: "" },
          { id: "optional-five", text: inlineText("5"), correct: true, feedback: "" },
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
          { id: "required-six", text: inlineText("6"), correct: false, feedback: "" },
          { id: "required-seven", text: inlineText("7"), correct: true, feedback: "" },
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
