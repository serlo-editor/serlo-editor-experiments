import { expect, test } from "bun:test"

import { mountEditor, useTestDom } from "@editor/test-utils/dom"
import { TextSelection } from "prosekit/pm/state"

import { createRichTextEditor, richTextDefinition } from "./index.ts"
import { geogebraEmbedUrl, youtubeEmbedUrl } from "./media.ts"

useTestDom()

test.each([
  { key: "Backspace", selected: 0 },
  { key: "Delete", selected: 1 },
])("$key in an empty line between images joins them", ({ key, selected }) => {
  const editor = mountEditor(
    createRichTextEditor({
      definition: richTextDefinition.block({ blocks: { paragraph: true, image: true } }),
      defaultContent: {
        type: "doc",
        content: [
          { type: "image", attrs: { src: "a" } },
          { type: "paragraph" },
          { type: "image", attrs: { src: "b" } },
        ],
      },
    }),
  )
  try {
    const { view } = editor
    view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 2)))
    const event = new window.KeyboardEvent("keydown", { key })
    view.someProp("handleKeyDown", (handle) => handle(view, event))

    expect(view.state.doc.childCount).toBe(2)
    expect(view.state.selection.from).toBe(selected)
  } finally {
    editor.unmount()
  }
})

test("authors describe an image with an alternative text that survives HTML", () => {
  const options = {
    definition: richTextDefinition.block({ blocks: { paragraph: true, image: true } }),
  }
  const editor = mountEditor(
    createRichTextEditor({
      ...options,
      defaultContent: { type: "doc", content: [{ type: "image", attrs: { src: "a" } }] },
    }),
  )
  try {
    const input = editor.view.dom.querySelector<HTMLInputElement>('.media-card input[type="text"]')!
    input.value = "Ein Dreieck"
    input.dispatchEvent(new window.Event("input"))

    const html = editor.getDocHTML()
    expect(html).toContain('alt="Ein Dreieck"')
    editor.setContent(html)
    expect(editor.state.doc.firstChild?.attrs.alt).toBe("Ein Dreieck")
  } finally {
    editor.unmount()
  }
})

test.each([
  ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ["https://example.org/watch?v=dQw4w9WgXcQ", null],
])("embeds %s", (url, id) => {
  expect(youtubeEmbedUrl(url)).toBe(id && `https://www.youtube-nocookie.com/embed/${id}`)
})

test.each([
  ["https://www.geogebra.org/m/abcd1234", "abcd1234"],
  ["abcd1234", "abcd1234"],
  ["https://example.org/m/abcd1234", null],
])("embeds GeoGebra %s", (url, id) => {
  expect(geogebraEmbedUrl(url)).toBe(id && `https://www.geogebra.org/material/iframe/id/${id}`)
})
