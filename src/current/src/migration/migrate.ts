import type { SnapshotOf } from "@editor/schema"
import { isObject } from "@editor/utils"

import type { ElementSnapshot } from "../blocks/arrangement/element.ts"
import { RichTextBlock } from "../blocks/rich-text/RichTextBlock.tsx"
import { Worksheet } from "../blocks/worksheet/Worksheet.tsx"
import { convertPlugin, type Part } from "./plugins.ts"
import { orParagraph } from "./rich-text.ts"
import { get, lossReporter, readString, type Loss } from "./source.ts"

export interface Migration {
  readonly worksheet: SnapshotOf<typeof Worksheet>
  /** What the new format cannot hold. Differences in layout, e.g. image widths, are left out. */
  readonly losses: readonly Loss[]
}

/**
 * Converts a document of the old Serlo Editor, with or without its metadata, to a worksheet.
 * Text becomes text elements, each exercise an element of its own.
 */
export function migrate(json: unknown): Migration {
  const root = { value: json, path: [] }
  const document = isObject(json) && "document" in json ? get(root, "document") : root
  if (readString(document, "plugin") === "") {
    throw new TypeError("Expected a document of the old Serlo Editor.")
  }

  const losses: Loss[] = []
  const usedIds = new Set<string>()
  const parts = convertPlugin(document, {
    report: lossReporter(losses),
    // Copied content can contain the same ID more than once.
    createId(source) {
      const oldId = readString(source, "id")
      const id = oldId === "" || usedIds.has(oldId) ? crypto.randomUUID() : oldId
      usedIds.add(id)
      return id
    },
  })
  const worksheet = Worksheet.createSnapshot({
    policy: { type: "practice", retries: "unlimited" },
    items: toElements(parts),
  })
  return { worksheet, losses }
}

/** Joins the rich text between exercises. */
function toElements(parts: readonly Part[]): ElementSnapshot[] {
  const elements: ElementSnapshot[] = []
  let nodes: Extract<Part, { kind: "node" }>["node"][] = []
  const flush = () => {
    if (nodes.length === 0) return
    const content = { type: "doc", content: orParagraph(nodes) }
    elements.push(RichTextBlock.createSnapshot({ content }))
    nodes = []
  }
  for (const part of parts) {
    if (part.kind === "node") {
      nodes.push(part.node)
      continue
    }
    flush()
    if (part.kind === "element") elements.push(part.element)
  }
  flush()
  return elements
}
