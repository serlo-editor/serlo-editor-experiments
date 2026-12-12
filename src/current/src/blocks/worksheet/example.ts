import type { RichTextJSON } from "@editor/rich-text"

import type { WorksheetContent } from "./Worksheet.tsx"

export const example = {
  type: "worksheet",
  id: "numbers",
  defaultInteraction: { type: "collective", maxAttempts: 2 },
  submission: true,
  children: [
    {
      type: "multiple-choice",
      id: "even",
      task: prompt("Welche Zahlen sind gerade?"),
      options: [option("two", "2", true), option("three", "3"), option("four", "4", true)],
      interaction: { type: "individual", maxAttempts: 2 },
    },
    {
      type: "multiple-choice",
      id: "prime",
      task: prompt("Welche Zahlen sind Primzahlen?"),
      options: [option("five", "5", true), option("six", "6"), option("seven", "7", true)],
      interaction: null,
    },
    {
      type: "single-choice",
      id: "sum",
      task: prompt("Wie viel ist 2 + 3?"),
      options: [option("a", "4"), option("b", "5", true)],
      interaction: null,
    },
    {
      type: "fill-in-the-gaps",
      id: "gap",
      interaction: null,
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Die kleinste Primzahl ist " },
              { type: "text", text: "2", marks: [{ type: "gap", attrs: { id: "smallest" } }] },
              { type: "text", text: "." },
            ],
          },
        ],
      },
    },
    {
      type: "open-response",
      id: "reason",
      task: prompt("Warum ist 1 keine Primzahl?"),
      minLength: 0,
      interaction: { type: "teacher-feedback" },
    },
  ],
} satisfies WorksheetContent

function prompt(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] }
}
function option(id: string, text: string, isCorrect = false) {
  return {
    id,
    isCorrect,
    text: { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] },
  }
}
