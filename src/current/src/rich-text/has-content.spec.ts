import { expect, test } from "bun:test"

import { hasContent } from "./has-content.ts"
import { createRichTextEditor, richTextDefinition } from "./index.ts"

const definition = richTextDefinition.block({ blocks: { paragraph: true, math: true } })

test.each([
  { name: "an empty paragraph", content: [], expected: false },
  { name: "whitespace", content: [{ type: "text", text: "  " }], expected: false },
  { name: "text", content: [{ type: "text", text: "Hallo" }], expected: true },
  { name: "a formula alone", content: [{ type: "math", attrs: { latex: "x" } }], expected: true },
])("reports $expected for $name", ({ content, expected }) => {
  const defaultContent = { type: "doc", content: [{ type: "paragraph", content: [...content] }] }
  const { doc } = createRichTextEditor({ definition, defaultContent }).state
  expect(hasContent(doc)).toBe(expected)
})
