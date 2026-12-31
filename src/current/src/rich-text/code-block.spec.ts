import { expect, test } from "bun:test"

import { mountEditor, useTestDom } from "@editor/test-utils/dom"
import { elementFromNode } from "prosekit/core"

import { createRichTextEditor, richTextDefinition } from "./index.ts"
import { renderStaticRichText } from "./static.ts"

useTestDom()

function createCodeEditor(language: string, code: string) {
  return createRichTextEditor({
    definition: richTextDefinition.block({ blocks: { paragraph: true, codeBlock: true } }),
    defaultContent: {
      type: "doc",
      content: [
        { type: "codeBlock", attrs: { language }, content: [{ type: "text", text: code }] },
      ],
    },
  })
}

function renderPreview(editor: ReturnType<typeof createCodeEditor>) {
  const root = elementFromNode(editor.state.doc)
  renderStaticRichText(root)
  return root
}

test.each([
  { language: "c", code: "return 0;", selector: ".hljs-keyword", token: "return" },
  { language: "java", code: "return 0;", selector: ".hljs-keyword", token: "return" },
  { language: "javascript", code: "return 0", selector: ".hljs-keyword", token: "return" },
  { language: "jsx", code: "const a = <b>x</b>", selector: ".hljs-name", token: "b" },
  { language: "markup", code: "<b>x</b>", selector: ".hljs-name", token: "b" },
  { language: "python", code: "return 0", selector: ".hljs-keyword", token: "return" },
  { language: "js", code: "return 0", selector: ".hljs-keyword", token: "return" },
])("highlights $language for learners", ({ language, code, selector, token }) => {
  const root = renderPreview(createCodeEditor(language, code))

  expect(root.querySelector(selector)?.textContent).toBe(token)
  expect(root.querySelector("pre")?.textContent).toBe(code)
})

test.each(["", "text", "unknown"])("shows language %p as plain text", (language) => {
  const root = renderPreview(createCodeEditor(language, "return <b>0</b>"))

  expect(root.querySelector("pre span")).toBeNull()
  expect(root.querySelector("pre")?.textContent).toBe("return <b>0</b>")
})

test("highlights nested tokens at their position in the editor", () => {
  const code = "const a = `x${1}y` // z"
  const editor = mountEditor(createCodeEditor("js", code))
  try {
    const { dom } = editor.view
    expect(dom.querySelector("select")?.value).toBe("javascript")
    expect(dom.querySelector("pre")?.textContent).toBe(code)
    expect(dom.querySelector(".hljs-subst.hljs-number")?.textContent).toBe("1")
    expect(dom.querySelector(".hljs-comment")?.textContent).toBe("// z")
  } finally {
    editor.unmount()
  }
})
