import type { RichTextJSON } from "@editor/rich-text"

/** Single-line rich text, such as an answer option. */
export function inlineText(text: string): RichTextJSON {
  return {
    type: "doc",
    content: [{ type: "inlineBlock", content: text ? [{ type: "text", text }] : [] }],
  }
}
