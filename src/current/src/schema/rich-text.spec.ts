import { expect, test } from "bun:test"

import { richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { describeWithStores } from "@editor/test-utils"
import { defineNodeSpec } from "prosekit/core"

import { array, object, richText } from "./index.ts"
import { openRoot } from "./root.ts"

const options = { definition: richTextDefinition.inline({ marks: { bold: true } }) }

function content(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] }
}

describeWithStores("rich-text schemas", (getStore) => {
  test("defaults inline and block rich text to valid empty documents", () => {
    const schema = object({
      inline: richText({ definition: richTextDefinition.inline() }),
      block: richText({ definition: richTextDefinition.block({ blocks: { paragraph: true } }) }),
    })
    const expected = {
      inline: { type: "doc", content: [{ type: "inlineBlock" }] },
      block: { type: "doc", content: [{ type: "paragraph" }] },
    }

    expect(schema.defaultValue()).toEqual(expected)
    expect(openRoot(getStore(), schema, expected).snapshot()).toEqual(expected)
  })

  test("exports ProseMirror JSON independently of stored and caller-owned content", () => {
    const initial = content("Hello")
    const document = openRoot(getStore(), richText(options), initial)

    expect(document.snapshot()).toEqual(content("Hello"))
    document.snapshot().content?.pop()
    expect(document.snapshot()).toEqual(content("Hello"))
    expect(initial).toEqual(content("Hello"))
  })

  test("opens existing content with its original ID", () => {
    const store = getStore()
    const schema = richText(options)
    const first = openRoot(store, schema, content("First"))
    const second = openRoot(store, schema, content("Ignored"))

    expect(second.id).toBe(first.id)
    expect(second.snapshot()).toEqual(content("First"))
  })

  test("preserves rich-text IDs when inserting and removing array siblings", () => {
    const document = openRoot(getStore(), object({ items: array(richText(options)) }), {
      items: [content("Kept")],
    })
    const items = document.items
    const originalId = items.children()[0]!.id

    items.insert(0, content("Inserted"))

    expect(document.snapshot()).toEqual({ items: [content("Inserted"), content("Kept")] })
    expect(items.children()[1]!.id).toBe(originalId)
    expect(items.children()[0]!.id).not.toBe(originalId)

    items.remove(0)

    expect(document.snapshot()).toEqual({ items: [content("Kept")] })
    expect(items.children()[0]!.id).toBe(originalId)
  })

  test("assigns a new ID when importing copied content", () => {
    const document = openRoot(getStore(), array(richText(options)), [content("Same")])
    const first = document.children()[0]!

    document.insert(1, first.snapshot())

    expect(document.children()[1]!.id).not.toBe(first.id)
    expect(document.snapshot()).toEqual([content("Same"), content("Same")])
  })

  test("imports custom nodes using caller extensions", () => {
    const schema = richText({
      definition: richTextDefinition.block({ blocks: { paragraph: true } }),
      extensions: [defineNodeSpec({ name: "customBlock", content: "inline*", group: "block" })],
    })
    const initial: RichTextJSON = {
      type: "doc",
      content: [{ type: "customBlock", content: [{ type: "text", text: "Custom" }] }],
    }

    const document = openRoot(getStore(), schema, initial)

    expect(document.snapshot()).toEqual(initial)
  })

  const invalidDocuments: { name: string; invalid: RichTextJSON }[] = [
    { name: "an unknown node", invalid: { type: "doc", content: [{ type: "unknown" }] } },
    { name: "an unconfigured block", invalid: { type: "doc", content: [{ type: "paragraph" }] } },
    {
      name: "multiple inline blocks",
      invalid: { type: "doc", content: [{ type: "inlineBlock" }, { type: "inlineBlock" }] },
    },
    {
      name: "an unconfigured mark",
      invalid: {
        type: "doc",
        content: [
          {
            type: "inlineBlock",
            content: [{ type: "text", text: "x", marks: [{ type: "italic" }] }],
          },
        ],
      },
    },
  ]
  test.each(invalidDocuments)("rejects $name without replacing existing content", ({ invalid }) => {
    const document = openRoot(getStore(), array(richText(options)), [content("Kept")])
    const originalId = document.children()[0]!.id

    expect(() => document.insert(1, invalid)).toThrow(RangeError)

    expect(document.snapshot()).toEqual([content("Kept")])
    expect(document.children()[0]!.id).toBe(originalId)
  })

  test.each([
    { name: "null", value: null },
    { name: "a string", value: "id" },
    { name: "an array", value: [] },
    { name: "an empty object", value: {} },
    { name: "an empty editor ID", value: { kind: "richText", editorId: "" } },
    { name: "a different kind", value: { kind: "cell", editorId: "rich-text:123" } },
  ])("rejects $name as rich-text cell metadata", ({ value }) => {
    const store = getStore()
    const ref = store.transact((write) => write.root.save(store.cell.create(value)))

    expect(() => richText(options).bind(store, ref)).toThrow(TypeError)
  })
})
