import { expect, test } from "bun:test"

import { openRoot } from "@editor/schema"
import { describeWithStores } from "@editor/test-utils"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { worksheetItems } from "./items.ts"

describeWithStores("worksheet items", (getStore) => {
  test("moves an item without changing its content or ID", () => {
    const text = RichTextBlock.defaultValue()
    const choice = MultipleChoice.defaultValue()
    const items = openRoot(getStore(), worksheetItems, [text, choice])

    items.move(text.id, 1)

    expect(items.snapshot()).toEqual([choice, text])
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
