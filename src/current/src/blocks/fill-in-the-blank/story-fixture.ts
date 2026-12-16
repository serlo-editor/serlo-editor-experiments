import type { SnapshotOf } from "@editor/schema"

import type { FillInTheBlank } from "./FillInTheBlank.tsx"

const country = { type: "gap", attrs: { id: "country" } }
const city = { type: "gap", attrs: { id: "city" } }

export const geography = {
  id: "geography",
  type: "fill-in-the-blank",
  content: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Geografie" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Die " },
          { type: "text", text: "Hauptstadt", marks: [{ type: "bold" }] },
          { type: "text", text: " von " },
          { type: "text", text: "Costa", marks: [{ type: "italic" }, country] },
          { type: "text", text: " Rica", marks: [country] },
          { type: "text", text: " ist " },
          { type: "text", text: "San José", marks: [city] },
          { type: "text", text: "." },
        ],
      },
    ],
  },
} satisfies SnapshotOf<typeof FillInTheBlank>
