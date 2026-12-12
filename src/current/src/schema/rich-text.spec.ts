import { expect, test } from "bun:test"

import { richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { describeWithStores } from "@editor/test-utils"

import { array, openRoot, richText } from "./index.ts"

const inline = richText({ definition: richTextDefinition.inline() })

test("empty rich text starts with an inline block or paragraph according to its mode", () => {
  const block = richText({ definition: richTextDefinition.block({ blocks: { paragraph: true } }) })

  expect(inline.defaultValue()).toEqual({ type: "doc", content: [{ type: "inlineBlock" }] })
  expect(block.defaultValue()).toEqual({ type: "doc", content: [{ type: "paragraph" }] })
})

describeWithStores("rich-text schemas", (getStore) => {
  test("copying a snapshot preserves content but gives the copy a new editor ID", () => {
    const content: RichTextJSON = {
      type: "doc",
      content: [{ type: "inlineBlock", content: [{ type: "text", text: "Hello" }] }],
    }
    const root = openRoot(getStore(), array(inline), [content])
    const first = root.children()[0]!

    root.insert(1, first.snapshot())

    expect(root.children()[1]!.id).not.toBe(first.id)
    expect(root.snapshot()).toEqual([content, content])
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
