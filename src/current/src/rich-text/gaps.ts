import { defineCommands, defineKeymap, defineMarkSpec, definePlugin, union } from "prosekit/core"
import { Fragment, Slice, type Mark, type Node } from "prosekit/pm/model"
import {
  Plugin,
  TextSelection,
  type Command,
  type EditorState,
  type Transaction,
} from "prosekit/pm/state"
import { Transform } from "prosekit/pm/transform"

export interface GapRange {
  readonly id: string
  readonly solution: string
  /** Further correct answers besides the solution in the text. */
  readonly alternatives: readonly string[]
  /** Whether calculations with the same value as an answer are correct as well, on by default. */
  readonly acceptsSameValue: boolean
  readonly from: number
  readonly to: number
}

/** Each contiguous mark is one gap, even if it spans several formatted text nodes. */
export function readGaps(doc: Node): GapRange[] {
  return collectRanges(doc).map(({ mark: _mark, ...gap }) => gap)
}

/** The gap the cursor touches or that contains the whole selection. */
export function findGap({ doc, selection }: EditorState): GapRange | undefined {
  return readGaps(doc).find((gap) => gap.from <= selection.from && selection.to <= gap.to)
}

/** Changes the accepted answers of the gap at the selection. */
export function updateGap(
  state: EditorState,
  changes: Partial<Pick<GapRange, "alternatives" | "acceptsSameValue">>,
): Transaction {
  const gap = findGap(state)
  if (!gap) return state.tr
  const { id, alternatives, acceptsSameValue } = gap
  const mark = state.schema.mark("gap", { id, alternatives, acceptsSameValue, ...changes })
  return state.tr.addMark(gap.from, gap.to, mark)
}

/** Replace solutions before serializing to DOM; the resulting empty slots carry only IDs. */
export function hideGapSolutions(doc: Node, gaps: readonly GapRange[]): Node {
  const transform = new Transform(doc)
  for (const { id, from, to } of [...gaps].reverse()) {
    const mark = doc.type.schema.mark("gap", { id })
    transform.replaceWith(from, to, doc.type.schema.text("\u00a0", [mark]))
  }
  return transform.doc
}

export function copyGaps(doc: Node): Node {
  const transform = new Transform(doc)
  for (const { mark, from, to } of collectRanges(doc)) {
    transform.addMark(from, to, mark.type.create({ ...mark.attrs, id: crypto.randomUUID() }))
  }
  return transform.doc
}

export function defineGap() {
  return union(
    defineMarkSpec({
      name: "gap",
      inclusive: false,
      attrs: {
        id: { default: null },
        alternatives: { default: null },
        acceptsSameValue: { default: true },
      },
      parseDOM: [
        {
          tag: 'span[data-gap="true"]',
          getAttrs: (element) => ({
            id: element.getAttribute("data-gap-id"),
            alternatives: parseAlternatives(element.getAttribute("data-gap-alternatives")),
            acceptsSameValue: element.getAttribute("data-gap-accepts-same-value") !== "false",
          }),
        },
      ],
      toDOM: (mark) => [
        "span",
        {
          "data-gap": "true",
          "data-gap-id": mark.attrs.id,
          "data-gap-alternatives":
            mark.attrs.alternatives && JSON.stringify(mark.attrs.alternatives),
          "data-gap-accepts-same-value": mark.attrs.acceptsSameValue === false ? "false" : null,
        },
        0,
      ],
    }),
    defineCommands({ toggleGap: () => toggleGap }),
    defineKeymap({ "Mod-Alt-g": toggleGap }),
    definePlugin(
      new Plugin({
        props: {
          transformPasted(slice) {
            return new Slice(rekeyFragment(slice.content), slice.openStart, slice.openEnd)
          },
        },
        appendTransaction(transactions, _, state) {
          if (!transactions.some(({ docChanged }) => docChanged)) return
          const tr = state.tr
          for (const { mark, id, from, to } of collectRanges(state.doc)) {
            if (mark.attrs.id !== id) tr.addMark(from, to, mark.type.create({ ...mark.attrs, id }))
          }
          if (tr.docChanged) return tr
        },
      }),
    ),
  )
}

const toggleGap: Command = (state, dispatch) => {
  const { selection, doc } = state
  const type = state.schema.marks.gap
  if (
    !type ||
    !(selection instanceof TextSelection) ||
    !selection.$from.sameParent(selection.$to) ||
    !selection.$from.parent.type.allowsMarkType(type)
  ) {
    return false
  }

  const { from, to } = selection
  const overlaps = collectRanges(doc).filter((gap) => gap.from < to && gap.to > from)
  if (!overlaps.length && !doc.textBetween(from, to).trim()) return false

  if (dispatch) {
    const tr = state.tr
    if (overlaps.length) {
      // Unmark the whole gap rather than splitting it into two new solutions.
      for (const gap of overlaps) tr.removeMark(gap.from, gap.to, type)
    } else {
      tr.addMark(from, to, type.create({ id: crypto.randomUUID() }))
    }
    dispatch(tr)
  }
  return true
}

function collectRanges(doc: Node): (GapRange & { mark: Mark })[] {
  const ranges: { mark: Mark; solution: string; from: number; to: number }[] = []
  doc.descendants((node, pos) => {
    const mark = node.marks.find((mark) => mark.type.name === "gap")
    if (!mark || !node.text) return
    const previous = ranges.at(-1)
    if (previous?.to === pos && previous.mark.eq(mark)) {
      previous.solution += node.text
      previous.to += node.nodeSize
    } else {
      ranges.push({ mark, solution: node.text, from: pos, to: pos + node.nodeSize })
    }
  })

  // Splitting a text block can leave the same ID on separate ranges. Keep the
  // first and derive fresh IDs without offsets or client-specific randomness.
  const reserved = new Set(ranges.map(({ mark }) => markId(mark)))
  const used = new Set<string>()
  return ranges.map((range) => {
    const original = markId(range.mark)
    let id = original
    if (!id || used.has(id)) {
      let suffix = 1
      do id = `${original ?? "gap"}:${suffix++}`
      while (reserved.has(id) || used.has(id))
    }
    used.add(id)
    return {
      ...range,
      id,
      alternatives: markAlternatives(range.mark),
      acceptsSameValue: range.mark.attrs.acceptsSameValue !== false,
    }
  })
}

function markId(mark: Mark): string | undefined {
  const id: unknown = mark.attrs.id
  return typeof id === "string" && id !== "" ? id : undefined
}

function markAlternatives(mark: Mark): string[] {
  const alternatives: unknown = mark.attrs.alternatives
  return Array.isArray(alternatives)
    ? alternatives.filter((alternative) => typeof alternative === "string")
    : []
}

/** Pasted HTML can contain anything. */
function parseAlternatives(json: string | null): unknown {
  try {
    return JSON.parse(json ?? "null")
  } catch {
    return null
  }
}

function rekeyFragment(fragment: Fragment, ids = new Map<string | undefined, string>()): Fragment {
  const nodes: Node[] = []
  fragment.forEach((node) => {
    if (!node.isText) {
      nodes.push(node.copy(rekeyFragment(node.content, ids)))
      return
    }
    nodes.push(
      node.mark(
        node.marks.map((mark) => {
          if (mark.type.name !== "gap") return mark
          const original = markId(mark)
          const id = ids.get(original) ?? crypto.randomUUID()
          ids.set(original, id)
          return mark.type.create({ ...mark.attrs, id })
        }),
      ),
    )
  })
  return Fragment.fromArray(nodes)
}
