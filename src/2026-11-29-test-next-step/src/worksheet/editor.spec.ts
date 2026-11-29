import { expect, spyOn, test } from "bun:test"

import { array, string } from "@editor/schema"
import { FlatDocumentStore } from "@editor/store"

import { Editor } from "./editor.ts"
import { RichTextBlock } from "./RichTextBlock.tsx"
import { WorksheetMode } from "./worksheet.ts"

test("editor opens schema default and publishes mode and content changes", () => {
  const editor = new Editor({ schema: string() })
  const observed: WorksheetMode[] = []
  const unsubscribe = editor.subscribe(() => observed.push(editor.mode))

  expect(editor.content.snapshot()).toBe("")
  expect(editor.mode).toBe(WorksheetMode.EditingContent)

  editor.content.set("Updated")
  editor.setMode(WorksheetMode.Answering)

  expect(editor.content.snapshot()).toBe("Updated")
  expect(observed).toEqual([WorksheetMode.EditingContent, WorksheetMode.Answering])
  unsubscribe()
  editor.dispose()
})

test("rich-text schema supplies initial block and paragraph", () => {
  const editor = new Editor({ schema: array(RichTextBlock) })

  expect(editor.content.snapshot()).toEqual([
    {
      id: expect.any(String),
      type: "text",
      content: { type: "doc", content: [{ type: "paragraph" }] },
    },
  ])
  editor.dispose()
})

test("external store remains usable after editor disposal", () => {
  const store = new FlatDocumentStore()
  const dispose = spyOn(store, "dispose")
  const editor = new Editor({ schema: string(), store })

  editor.dispose()

  expect(dispose).not.toHaveBeenCalled()
  store.dispose()
})
