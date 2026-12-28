import { EditorMode } from "@editor/editor"
import type { RichTextJSON } from "@editor/rich-text"
import type { SnapshotOf } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"

import { SingleElement } from "../single-element/SingleElement.tsx"
import { RichTextBlock } from "./RichTextBlock.tsx"

const content = {
  id: "test",
  type: "text",
  content: {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Rich text" }] },
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Write " },
          { type: "text", marks: [{ type: "bold" }], text: "formatted" },
          { type: "text", text: " learning content." },
        ],
      },
    ],
  },
} satisfies SnapshotOf<typeof RichTextBlock>

const text = (text: string) => ({ type: "text", text })
const paragraph = (...content: RichTextJSON[]) => ({ type: "paragraph", content })
const picture = (color: string) => ({
  type: "image",
  attrs: {
    src: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`,
  },
})
const cell = (type: string, value: string) => ({ type, content: [paragraph(text(value))] })

const allBlocks = {
  id: "all-blocks",
  type: "text",
  content: {
    type: "doc",
    content: [
      paragraph(
        text("Nach "),
        { type: "math", attrs: { latex: "a^2 + b^2 = c^2", display: false } },
        text(" gilt der "),
        {
          type: "text",
          marks: [{ type: "link", attrs: { href: "https://de.serlo.org" } }],
          text: "Satz des Pythagoras",
        },
        text(", in JavaScript mit "),
        { type: "text", marks: [{ type: "code" }], text: "Math.hypot" },
        text("."),
      ),
      {
        type: "box",
        attrs: { type: "remember" },
        content: [
          { type: "boxTitle", content: [text("Hypotenuse")] },
          { type: "boxContent", content: [paragraph(text("Die längste Seite."))] },
        ],
      },
      {
        type: "spoiler",
        content: [
          { type: "spoilerTitle", content: [text("Tipp")] },
          { type: "spoilerContent", content: [paragraph(text("Zeichne eine Skizze."))] },
        ],
      },
      {
        type: "equationChain",
        attrs: {
          steps: [
            { left: "2x + 1", sign: "=", right: "5", operation: "-1", note: "" },
            { left: "2x", sign: "=", right: "4", operation: "", note: "" },
          ],
        },
      },
      {
        type: "table",
        content: [
          {
            type: "tableRow",
            content: [cell("tableHeaderCell", "Seite"), cell("tableHeaderCell", "Länge")],
          },
          { type: "tableRow", content: [cell("tableCell", "a"), cell("tableCell", "3")] },
        ],
      },
      {
        type: "codeBlock",
        attrs: { language: "javascript" },
        content: [text("const c = Math.hypot(3, 4) // 5")],
      },
      picture("#5364c8"),
      picture("#e57a6e"),
    ],
  },
} satisfies SnapshotOf<typeof RichTextBlock>

export const Default = createEditorStory({
  schema: SingleElement,
  initialContent: { ...SingleElement.defaultValue(), element: content },
  mode: EditorMode.EditingContent,
})

export const Empty = createEditorStory({ schema: SingleElement, mode: EditorMode.EditingContent })

export const AllBlocks = createEditorStory({
  schema: SingleElement,
  initialContent: { ...SingleElement.defaultValue(), element: allBlocks },
  mode: EditorMode.EditingContent,
})
