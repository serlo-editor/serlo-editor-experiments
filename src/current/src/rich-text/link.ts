import type { Mark } from "prosekit/pm/model"
import type { EditorState, Transaction } from "prosekit/pm/state"

export interface LinkRange {
  readonly href: string
  readonly from: number
  readonly to: number
}

/** The link the cursor touches or the selection overlaps, in the block where the selection starts. */
export function findLink({ selection }: EditorState): LinkRange | undefined {
  const { $from, from, to, empty } = selection
  const links: { mark: Mark; from: number; to: number }[] = []
  $from.parent.forEach((node, offset) => {
    const mark = node.marks.find(({ type }) => type.name === "link")
    if (!mark) return
    const start = $from.start() + offset
    const end = start + node.nodeSize
    const previous = links.at(-1)
    // formatting inside a link splits it into several nodes
    if (previous?.to === start && previous.mark.eq(mark)) previous.to = end
    else links.push({ mark, from: start, to: end })
  })
  const link = links.find((link) =>
    empty ? link.from <= from && from <= link.to : link.from < to && from < link.to,
  )
  return link && { href: String(link.mark.attrs.href), from: link.from, to: link.to }
}

/** Changes the link at the selection, links the selected text or inserts the text "Link". */
export function setLink(state: EditorState, href: string): Transaction {
  const { tr, schema, selection } = state
  const mark = schema.mark("link", { href })
  const link = findLink(state)
  if (!link && selection.empty) {
    const marks = mark.addToSet(state.storedMarks ?? selection.$from.marks())
    return tr.replaceSelectionWith(schema.text("Link", marks), false)
  }
  const { from, to } = link ?? selection
  return tr.addMark(from, to, mark)
}

export function removeLink(state: EditorState): Transaction {
  const link = findLink(state)
  return link ? state.tr.removeMark(link.from, link.to, state.schema.marks.link) : state.tr
}

/** Links always lead to other websites: open them in a new tab and keep crawlers from following. */
export const externalLinkAttributes = {
  target: "_blank",
  rel: "external nofollow noopener noreferrer",
}

/** The URL of what an author entered, "https://" is optional. Null when it is not a web or mail link. */
export function parseLink(text: string): string | null {
  // paths such as "/1234" have no website to lead to
  if (/^\/(?!\/)/.test(text)) return null
  const href = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text.replace(/^\/\//, "")}`
  return URL.canParse(href) && ["http:", "https:", "mailto:"].includes(new URL(href).protocol)
    ? href
    : null
}
