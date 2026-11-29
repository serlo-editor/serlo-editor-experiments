import { expect, test } from "bun:test"

import { richTextDefinition, type RichTextJSON } from "@editor/rich-text"
import { describeWithStores } from "@editor/test-utils"

import { array, object, richText } from "./index.ts"
import { openRoot } from "./open-root.ts"

const options = { definition: richTextDefinition.inline({ marks: { bold: true } }) }

function content(text: string): RichTextJSON {
  return { type: "doc", content: [{ type: "inlineBlock", content: [{ type: "text", text }] }] }
}

describeWithStores("rich-text schemas", (getStore) => {
  test("defaults inline and block rich text to empty documents", () => {
    const schema = object({
      inline: richText({ definition: richTextDefinition.inline() }),
      block: richText({ definition: richTextDefinition.block({ blocks: { paragraph: true } }) }),
    })
    const expected = {
      inline: { type: "doc", content: [{ type: "inlineBlock" }] },
      block: { type: "doc", content: [{ type: "paragraph" }] },
    }

    expect(schema.defaultValue()).toEqual(expected)
  })

  test("snapshots the stored rich-text document", () => {
    const document = openRoot(getStore(), richText(options), content("Hello"))

    expect(document.snapshot()).toEqual(content("Hello"))
  })

  test("assigns a new ID when importing copied content", () => {
    const document = openRoot(getStore(), array(richText(options)), [content("Same")])
    const first = document.children()[0]!

    document.insert(1, first.snapshot())

    expect(document.children()[1]!.id).not.toBe(first.id)
    expect(document.snapshot()).toEqual([content("Same"), content("Same")])
  })

  test.each([
    { name: "null", value: null },
    { name: "an empty editor ID", value: { kind: "richText", editorId: "" } },
    { name: "a different kind", value: { kind: "cell", editorId: "rich-text:123" } },
  ])("rejects $name as rich-text cell metadata", ({ value }) => {
    const store = getStore()
    const ref = store.transact((write) => write.root.save(store.cell.create(value)))

    expect(() => richText(options).bind(store, ref)).toThrow(TypeError)
  })
})
