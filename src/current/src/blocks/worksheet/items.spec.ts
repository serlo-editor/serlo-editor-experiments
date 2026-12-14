import { expect, test } from "bun:test"

import { openRoot } from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { worksheetItems } from "./items.ts"

describeWithStores("worksheet items", (getStore) => {
  test("moves an item in a single update without replacing its rich-text editor", () => {
    const text = RichTextBlock.defaultValue()
    const choice = MultipleChoice.defaultValue()
    const store = getStore()
    const items = openRoot(store, worksheetItems, [text, choice])
    const [original] = items.children()
    if (original?.type !== "text") throw new Error("Expected a text block")
    const revision = store.getRevision()

    items.move(text.id, 1)
    items.move(text.id, 1)

    expect(items.snapshot()).toEqual([choice, text])
    expect(store.getRevision()).toBe(revision + 1)
    const [, moved] = items.children()
    expect(moved?.type === "text" && moved.content.getEditor()).toBe(original.content.getEditor())
  })

  test("inserts and removes by ID after the visual order changes", () => {
    const text = RichTextBlock.defaultValue()
    const choice = MultipleChoice.defaultValue()
    const inserted = RichTextBlock.defaultValue()
    const items = openRoot(getStore(), worksheetItems, [text, choice])
    items.move(choice.id, -1)

    items.insert(text.id, inserted)
    items.remove(choice.id)

    expect(items.snapshot()).toEqual([inserted, text])
  })
})
