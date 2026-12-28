import { expect, test } from "bun:test"

import { TextSelection } from "prosekit/pm/state"

import { createRichTextEditor, richTextDefinition } from "./index.ts"
import { findLink, parseLink, removeLink, setLink } from "./link.ts"

test.each([
  ["https://serlo.org/a", "https://serlo.org/a"],
  ["serlo.org", "https://serlo.org"],
  ["//serlo.org", "https://serlo.org"],
  ["mailto:hi@example.org", "mailto:hi@example.org"],
  ["javascript:alert(1)", null],
  ["/1234", null],
  ["", null],
])("parses %j as %j", (text, href) => {
  expect(parseLink(text)).toBe(href)
})

const link = (href: string) => ({ type: "link", attrs: { href, target: null, rel: null } })
const a = link("https://a.org")
const b = link("https://b.org")

/** "x", then "aabb" linking to a.org with "bb" in bold, then "cc" linking to b.org, then "y" */
function stateWithSelection(from: number, to = from) {
  const { state } = createRichTextEditor({
    definition: richTextDefinition.inline({ marks: { bold: true, link: true } }),
    defaultContent: {
      type: "doc",
      content: [
        {
          type: "inlineBlock",
          content: [
            { type: "text", text: "x" },
            { type: "text", text: "aa", marks: [a] },
            { type: "text", text: "bb", marks: [a, { type: "bold" }] },
            { type: "text", text: "cc", marks: [b] },
            { type: "text", text: "yz" },
          ],
        },
      ],
    },
  })
  return state.apply(state.tr.setSelection(TextSelection.create(state.doc, from, to)))
}

test.each([
  { name: "cursor in a link", from: 3, to: 3, href: "https://a.org" },
  { name: "selected link", from: 6, to: 8, href: "https://b.org" },
  { name: "cursor outside", from: 9, to: 9, href: undefined },
  { name: "selection next to a link", from: 1, to: 2, href: undefined },
])("finds the link at the selection: $name", ({ from, to, href }) => {
  expect(findLink(stateWithSelection(from, to))?.href).toBe(href)
})

test("changes and removes the whole link, but not the one next to it", () => {
  const changed = stateWithSelection(3)
  const next = changed.apply(setLink(changed, "https://new.org"))
  expect(findLink(next)).toEqual({ href: "https://new.org", from: 2, to: 6 })

  const removed = next.apply(removeLink(next))
  expect(findLink(removed)).toBeUndefined()
  const neighbor = removed.apply(removed.tr.setSelection(TextSelection.create(removed.doc, 7)))
  expect(findLink(neighbor)).toEqual({ href: "https://b.org", from: 6, to: 8 })
})

test("links the selected text, or inserts text when nothing is selected", () => {
  const selected = stateWithSelection(8, 9)
  const linked = selected.apply(setLink(selected, "https://new.org"))
  expect(linked.doc.textContent).toBe("xaabbccyz")
  expect(findLink(linked)).toEqual({ href: "https://new.org", from: 8, to: 9 })

  const cursor = stateWithSelection(9)
  const inserted = cursor.apply(setLink(cursor, "https://new.org"))
  expect(inserted.doc.textContent).toBe("xaabbccyLinkz")
  expect(findLink(inserted)).toEqual({ href: "https://new.org", from: 9, to: 13 })
})
