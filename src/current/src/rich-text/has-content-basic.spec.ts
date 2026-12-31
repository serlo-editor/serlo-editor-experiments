import { expect, test } from "bun:test"

import { Schema } from "prosekit/pm/model"

import { hasContent } from "./has-content.ts"

const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    paragraph: { group: "block", content: "inline*" },
    image: { inline: true, group: "inline", atom: true },
    text: { group: "inline" },
  },
})

test("reports whether a rich text document has visible content", () => {
  const doc = (...content: ReturnType<typeof schema.text>[]) =>
    schema.node("doc", null, [schema.node("paragraph", null, content)])

  expect(hasContent(doc())).toBe(false)
  expect(hasContent(doc(schema.text("   ")))).toBe(false)
  expect(hasContent(doc(schema.text("Hello")))).toBe(true)
  expect(
    hasContent(schema.node("doc", null, [schema.node("paragraph", null, [schema.node("image")])])),
  ).toBe(true)
})
