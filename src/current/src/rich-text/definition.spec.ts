import { expect, test } from "bun:test"

import { createEditor } from "prosekit/core"

import { defineRichTextExtension, richTextDefinition } from "./definition.ts"

test.each([
  { name: "bold", marks: { bold: true }, mark: { type: "bold" } },
  { name: "italic", marks: { italic: true }, mark: { type: "italic" } },
  { name: "code", marks: { code: true }, mark: { type: "code" } },
  {
    name: "link",
    marks: { link: true },
    mark: { type: "link", attrs: { href: "https://serlo.org", target: null, rel: null } },
  },
  {
    name: "gap",
    marks: { gap: true },
    mark: {
      type: "gap",
      attrs: { id: "gap-1", alternatives: ["Marker"], acceptsSameValue: false },
    },
  },
])("imports $name marks only when enabled", ({ marks, mark }) => {
  const defaultContent = {
    type: "doc",
    content: [{ type: "inlineBlock", content: [{ type: "text", text: "Marked", marks: [mark] }] }],
  }
  const editor = createEditor({
    extension: defineRichTextExtension(richTextDefinition.inline({ marks })),
    defaultContent,
  })

  expect(editor.getDocJSON()).toEqual(defaultContent)
  expect(() =>
    createEditor({
      extension: defineRichTextExtension(richTextDefinition.inline()),
      defaultContent,
    }),
  ).toThrow(RangeError)
})

test("supports headings with a default level", () => {
  const editor = createEditor({
    extension: defineRichTextExtension(
      richTextDefinition.block({ blocks: { paragraph: true, heading: true } }),
    ),
    defaultContent: {
      type: "doc",
      content: [{ type: "heading", content: [{ type: "text", text: "Title" }] }],
    },
  })

  expect(editor.getDocJSON().content?.[0]).toEqual({
    type: "heading",
    attrs: { level: 1 },
    content: [{ type: "text", text: "Title" }],
  })
})

test.each([
  { name: "ordered-only", blocks: { paragraph: true, orderedList: true }, kind: "ordered" },
  {
    name: "both",
    blocks: { paragraph: true, orderedList: true, bulletList: true },
    kind: "bullet",
  },
])("defaults $name lists to $kind", ({ blocks, kind }) => {
  const editor = createEditor({
    extension: defineRichTextExtension(richTextDefinition.block({ blocks })),
    defaultContent: { type: "doc", content: [{ type: "list", content: [{ type: "paragraph" }] }] },
  })

  expect(editor.getDocJSON().content?.[0]?.attrs?.kind).toBe(kind)
})
