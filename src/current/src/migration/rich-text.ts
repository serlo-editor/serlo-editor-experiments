import type { RichTextJSON } from "@editor/rich-text"
import { parseLink } from "@editor/rich-text/link"

import { get, items, readNumber, readString, type ReportLoss, type Source } from "./source.ts"

type Marks = NonNullable<RichTextJSON["marks"]>

/** Converts the Slate elements of an old text plugin; a text without content has no nodes. */
export function convertText(state: Source, report: ReportLoss): RichTextJSON[] {
  const nodes = items(state).flatMap((element) => convertElement(element, report))
  return nodes.some(hasContent) ? nodes : []
}

function convertElement(element: Source, report: ReportLoss): RichTextJSON[] {
  const children = get(element, "children")
  switch (readString(element, "type")) {
    case "h": {
      const level = Math.min(6, Math.max(1, readNumber(element, "level")))
      return [{ type: "heading", attrs: { level }, content: convertInline(children, [], report) }]
    }
    case "unordered-list":
      return convertList(children, "bullet", report)
    case "ordered-list":
      return convertList(children, "ordered", report)
    case "math":
      return [paragraph(convertInlineNode(element, [], report))]
    default:
      return splitLines(convertInline(children, [], report)).map(paragraph)
  }
}

/** The new editor has no line breaks inside of paragraphs. */
function splitLines(nodes: readonly RichTextJSON[]): RichTextJSON[][] {
  const lines: RichTextJSON[][] = [[]]
  for (const node of nodes) {
    const texts = node.type === "text" ? (node.text ?? "").split("\n") : []
    if (texts.length < 2) {
      lines.at(-1)?.push(node)
      continue
    }
    texts.forEach((text, index) => {
      if (index > 0) lines.push([])
      if (text !== "") lines.at(-1)?.push(Object.assign({}, node, { text }))
    })
  }
  return lines
}

/** The new editor has no list around the items: each one is a list node of its own. */
function convertList(children: Source, kind: string, report: ReportLoss): RichTextJSON[] {
  return items(children).map((item) => ({
    type: "list",
    attrs: { kind },
    content: orParagraph(
      items(get(item, "children")).flatMap((child) => convertElement(child, report)),
    ),
  }))
}

function convertInline(children: Source, marks: Marks, report: ReportLoss): RichTextJSON[] {
  return items(children).flatMap((child) => convertInlineNode(child, marks, report))
}

function convertInlineNode(node: Source, marks: Marks, report: ReportLoss): RichTextJSON[] {
  const children = get(node, "children")
  switch (readString(node, "type")) {
    case "math": {
      const latex = readString(node, "src")
      if (latex.trim() === "") return []
      const display = get(node, "inline").value === false
      return [{ type: "math", attrs: { latex, display }, marks }]
    }
    case "a": {
      const href = absoluteUrl(readString(node, "href"))
      if (href === null) report(node, "Link target does not work outside of the old page.")
      const link = href === null ? [] : [{ type: "link", attrs: { href } }]
      return convertInline(children, [...marks, ...link], report)
    }
    case "textBlank":
      return convertBlank(node, marks, report)
    case "":
      return convertLeaf(node, marks, report)
    default:
      return convertInline(children, marks, report)
  }
}

function convertBlank(node: Source, marks: Marks, report: ReportLoss): RichTextJSON[] {
  const answers = items(get(node, "correctAnswers"))
    .map((answer) => readString(answer, "answer"))
    .filter((answer) => answer.trim() !== "")
  const [solution, ...alternatives] = answers
  if (solution === undefined) {
    report(node, "Blank without a correct answer.")
    return []
  }
  const attrs = {
    id: readString(node, "blankId") || crypto.randomUUID(),
    alternatives,
    // Old blanks without this setting accept equivalents as well.
    acceptsSameValue: get(node, "acceptMathEquivalents").value !== false,
  }
  return [{ type: "text", text: solution, marks: [...marks, { type: "gap", attrs }] }]
}

function convertLeaf(node: Source, marks: Marks, report: ReportLoss): RichTextJSON[] {
  const text = readString(node, "text")
  if (text === "") return []
  if (get(node, "color").value !== undefined) report(node, "Text color.")
  const bold = get(node, "strong").value === true ? [{ type: "bold" }] : []
  const italic = get(node, "em").value === true ? [{ type: "italic" }] : []
  const code = get(node, "code").value === true ? [{ type: "code" }] : []
  return [{ type: "text", text, marks: [...marks, ...bold, ...italic, ...code] }]
}

/** Content on serlo.org was linked by its ID, as in `/1555`, sometimes as `1555` or `\1555`. */
export function absoluteUrl(href: string): string | null {
  const url = href.trim().replace(/^\\/, "/")
  return /^(\/(?!\/)|\d+$)/.test(url)
    ? `https://serlo.org/${url.replace(/^\//, "")}`
    : parseLink(url)
}

export function paragraph(content: RichTextJSON[]): RichTextJSON {
  return { type: "paragraph", content }
}

export function heading(level: number, text: string): RichTextJSON {
  return { type: "heading", attrs: { level }, content: plainText(text) }
}

export function linkParagraph(href: string, text: string): RichTextJSON {
  return paragraph([{ type: "text", text, marks: [{ type: "link", attrs: { href } }] }])
}

/** ProseMirror does not allow empty text nodes. */
export function plainText(text: string): RichTextJSON[] {
  return text === "" ? [] : [{ type: "text", text }]
}

export function orParagraph(nodes: RichTextJSON[]): RichTextJSON[] {
  return nodes.length === 0 ? [paragraph([])] : nodes
}

const gapNodes = new Set([
  "text",
  "paragraph",
  "heading",
  "list",
  "table",
  "tableRow",
  "tableCell",
  "tableHeaderCell",
])

/** Reduces content to what texts with gaps support. */
export function toGapContent(
  nodes: readonly RichTextJSON[],
  source: Source,
  report: ReportLoss,
): RichTextJSON[] {
  return nodes.flatMap((node): RichTextJSON[] => {
    const marks = node.marks?.filter(({ type }) => type !== "link" && type !== "code")
    if (marks?.length !== node.marks?.length) {
      report(source, "Link or inline code in a text with blanks.")
    }
    const allowed = marks ? { marks } : {}
    if (node.type === "math") {
      report(source, "Formula in a text with blanks, kept as TeX source.")
      return [{ type: "text", text: `$${latexOf(node)}$`, ...allowed }]
    }
    if (!gapNodes.has(node.type)) {
      report(source, `"${node.type}" in a text with blanks.`)
      return []
    }
    const children = childrenOf(node)
    const content = toGapContent(children, source, report)
    const isCell = node.type === "tableCell" || node.type === "tableHeaderCell"
    return [
      Object.assign(
        {},
        node,
        allowed,
        children.length > 0 && { content: isCell ? orParagraph(content) : content },
      ),
    ]
  })
}

/** For the options of choice exercises, which support formulas and inline code on a single line. */
export function toOptionText(
  nodes: readonly RichTextJSON[],
  source: Source,
  report: ReportLoss,
): RichTextJSON {
  const content = inlineLeaves(nodes).map((leaf): RichTextJSON => {
    const marks = leaf.marks?.filter(({ type }) => type === "code") ?? []
    if (marks.length !== (leaf.marks?.length ?? 0)) {
      report(source, "Bold, italic or linked text in an answer option.")
    }
    return Object.assign({}, leaf, { marks })
  })
  return { type: "doc", content: [{ type: "inlineBlock", content }] }
}

/** For fields without formatting, e.g. the feedback for an answer. */
export function toPlainText(
  nodes: readonly RichTextJSON[],
  source: Source,
  report: ReportLoss,
): string {
  const leaves = inlineLeaves(nodes)
  if (leaves.some(({ type }) => type === "math")) {
    report(source, "Formula in a plain text field, kept as TeX source.")
  }
  if (leaves.some(({ marks }) => marks?.length)) {
    report(source, "Formatting or links in a plain text field.")
  }
  return leaves.map((leaf) => (leaf.type === "math" ? `$${latexOf(leaf)}$` : leaf.text)).join("")
}

/** For fields written in TeX, e.g. the notes between equations. */
export function toTeX(nodes: readonly RichTextJSON[], source: Source, report: ReportLoss): string {
  const leaves = inlineLeaves(nodes)
  if (leaves.some(({ marks }) => marks?.length)) {
    report(source, "Formatting or links in a note between equations.")
  }
  return leaves
    .map((leaf) =>
      leaf.type === "math" ? latexOf(leaf) : `\\text{${escapeTeX(String(leaf.text))}}`,
    )
    .join("")
}

function escapeTeX(text: string): string {
  return text.replace(/[\\{}$&#%_^~]/g, (character) => {
    switch (character) {
      case "\\":
        return "\\textbackslash{}"
      case "^":
        return "\\textasciicircum{}"
      case "~":
        return "\\textasciitilde{}"
      default:
        return `\\${character}`
    }
  })
}

/** Texts and formulas in reading order, with a space between blocks. */
function inlineLeaves(nodes: readonly RichTextJSON[]): RichTextJSON[] {
  return nodes.flatMap((node, index) => {
    if (node.type === "text" || node.type === "math") return [node]
    const leaves = inlineLeaves(childrenOf(node))
    return index > 0 && leaves.length > 0 ? [...plainText(" "), ...leaves] : leaves
  })
}

function latexOf(node: RichTextJSON): string {
  return String(node.attrs?.latex)
}

function hasContent(node: RichTextJSON): boolean {
  if (node.type === "text") return node.text !== undefined && node.text.trim() !== ""
  return node.type === "math" || childrenOf(node).some(hasContent)
}

/** ProseKit types children less strictly than their parent, but they are JSON as well. */
export function childrenOf(node: RichTextJSON): RichTextJSON[] {
  return (node.content ?? []) as RichTextJSON[]
}
