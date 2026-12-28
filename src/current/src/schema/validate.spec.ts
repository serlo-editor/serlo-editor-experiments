import { expect, test } from "bun:test"

import { richTextDefinition } from "@editor/rich-text"

import { array, count, object, record, richText, string, validate } from "./index.ts"

const text = richText({
  definition: richTextDefinition.block({
    marks: { bold: true, link: true },
    blocks: { paragraph: true, heading: true },
  }),
})
const schema = object({ title: string(), items: array(object({ text })), scores: record(count()) })
const paragraph = (...content: object[]) => ({ type: "paragraph", content })
const document = (...content: object[]) => ({
  title: "",
  items: [{ text: { type: "doc", content } }],
  scores: { a: 1 },
})
const valid = document(paragraph())
const bold = { type: "bold" }
const link = { type: "link", attrs: { href: "https://example.org" } }

test("accepts snapshots, including rich text that ProseMirror normalizes", () => {
  expect(validate(schema, schema.defaultValue())).toEqual([])
  expect(
    validate(
      schema,
      document(
        { type: "heading", content: [] },
        paragraph({ type: "text", text: "a", marks: [] }, { type: "text", text: "b" }),
        paragraph({ type: "text", text: "a", marks: [bold, link] }),
        paragraph({ type: "text", text: "a", marks: [link, bold] }),
      ),
    ),
  ).toEqual([])
})

test.each([
  [null, "", "Expected object."],
  [{ ...valid, title: 1 }, "title", "Expected string cell."],
  [{ ...valid, items: {} }, "items", "Expected array."],
  [{ ...valid, items: [valid.items[0], null] }, "items[1]", "Expected object."],
  [{ ...valid, scores: [] }, "scores", "Expected object."],
  [{ ...valid, scores: { a: -1 } }, "scores.a", "Expected count cell."],
  [document({ type: "bogus" }), "items[0].text", "Unknown node type: bogus"],
])("locates the invalid value in %j", (json, path, message) => {
  expect(validate(schema, json)).toEqual([{ path, message }])
})

test("lists every field that loading would drop or fill in", () => {
  const json = { ...document({ type: "paragraph", attrs: { align: "left" } }), extra: true }

  expect(validate(schema, { ...json, items: [...json.items, {}] })).toEqual([
    { path: "items[0].text.content[0].attrs", message: "Unknown field." },
    { path: "items[1].text", message: "Missing field." },
    { path: "extra", message: "Unknown field." },
  ])
})
