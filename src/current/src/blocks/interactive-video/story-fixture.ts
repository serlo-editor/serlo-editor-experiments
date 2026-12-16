import type { SnapshotOf } from "@editor/schema"

import { InteractiveVideo } from "./InteractiveVideo.tsx"

// Eight seconds of locally encoded black WebM, with no network or wall-clock dependency.
export const videoSource =
  "data:video/webm;base64,GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAAK0EU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggKe7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjIuMy4xMDBXQYxMYXZmNjIuMy4xMDBEiYhAv0AAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIvfV2LNugP3+cgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4Q7msoA4JCwgSC6gSCagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYyLjMuMTAwc3PWY8CLY8WIvfV2LNugP39nyKFFo4dFTkNPREVSRIeUTGF2YzYyLjExLjEwMCBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjA4LjAwMDAwMDAwMAAfQ7Z1QLXngQCjpIEAAIAwAgCdASogACAAAEcIhYWImYSIAgIAB5DzycD+/6tQgKOagQPoANEBAAEQEAAYAB5X9AwAD5gA/v+rUICjmoEH0ADRAQABEBAAGAAeV/QMAA+YAP7/q1CAo5qBC7gA0QEAARAQABgAHlf0DAAPmAD+/6tQgKOagQ+gANEBAAEQEAAYAB5X9AwAD5gA/v+rUICjmoETiADRAQABEBAAGAAeV/QMAA+YAP7/q1CAH0O2dbvnghdwo5qBAAAA0QEAARAQABgAHlf0DAAPmD+/6tQgKOZgQPoALEBAAEQEBRgAHlf0DAAPmD+/6tQgBxTu2uRu4+zgQC3iveBAfGCAaPwgQM="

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
