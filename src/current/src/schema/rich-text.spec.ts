import { describe, expect, test } from "bun:test"

import { richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { describeWithStores } from "@editor/test-utils"

import { array, openRoot, richText } from "./index.ts"

const inline = richText({ definition: richTextDefinition.inline() })

describe("richText().isSnapshot()", () => {
  test("accepts valid documents and rejects invalid structures", () => {
    expect(inline.isSnapshot(inline.defaultValue())).toBe(true)
    expect(inline.isSnapshot({ type: "doc", content: [{ type: "unknown" }] })).toBe(false)
    expect(inline.isSnapshot({ type: "doc", content: 3 })).toBe(false)
  })
})

describe("richText().defaultValue()", () => {
  test("starts inline content with an inline block", () => {
    expect(inline.defaultValue()).toEqual({ type: "doc", content: [{ type: "inlineBlock" }] })
  })

  test("starts block content with a paragraph", () => {
    const block = richText({
      definition: richTextDefinition.block({ blocks: { paragraph: true } }),
    })

    expect(block.defaultValue()).toEqual({ type: "doc", content: [{ type: "paragraph" }] })
  })
})

describeWithStores("rich-text schemas", (getStore) => {
  test("binds a value to its schema class", () => {
    const value = openRoot(getStore(), inline, inline.defaultValue())

    expect(value instanceof inline).toBe(true)
    expect(value.constructor).toBe(inline)
  })

  test("copying a snapshot preserves its content", () => {
    const content: RichTextJSON = {
      type: "doc",
      content: [{ type: "inlineBlock", content: [{ type: "text", text: "Hello" }] }],
    }
    const root = openRoot(getStore(), array(inline), [content])
    const first = root.children()[0]!

    root.insert(1, first.snapshot())

    expect(root.snapshot()).toEqual([content, content])
  })

  test("copying a snapshot gives the copy a new editor ID", () => {
    const root = openRoot(getStore(), array(inline), [inline.defaultValue()])
    const first = root.children()[0]!

    root.insert(1, first.snapshot())

    expect(root.children()[1]!.id).not.toBe(first.id)
  })

  test.each([
    { name: "null", value: null },
    { name: "an empty editor ID", value: { kind: "richText", editorId: "" } },
    { name: "a different kind", value: { kind: "cell", editorId: "rich-text:123" } },
  ])("rejects $name as rich-text cell metadata", ({ value }) => {
    const store = getStore()
    const ref = store.root.getOrCreate(() => store.cell.create(value))

    expect(() => inline.bind(store, ref)).toThrow(TypeError)
  })
})
