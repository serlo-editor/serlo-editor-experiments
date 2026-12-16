import type { ElementSnapshot } from "@editor/blocks/arrangement/element"
import { FillInTheBlank } from "@editor/blocks/fill-in-the-blank/FillInTheBlank"
import { MultipleChoice } from "@editor/blocks/multiple-choice/MultipleChoice"
import { RichTextBlock } from "@editor/blocks/rich-text/RichTextBlock"
import { SingleChoice } from "@editor/blocks/single-choice/SingleChoice"
import type { WorksheetItemTarget } from "@editor/blocks/worksheet/authoring-assistant"
import type { Worksheet } from "@editor/blocks/worksheet/Worksheet"
import type { Editor } from "@editor/editor"
import type { RichTextJSON } from "@editor/rich-text"
import { isObject } from "@editor/utils"

export type Target = { kind: "worksheet" } | WorksheetItemTarget

export function applyDraft(
  editor: Editor<typeof Worksheet>,
  revision: number,
  target: Target,
  draft: unknown,
): number {
  if (editor.getRevision() !== revision) {
    throw new Error("Das Arbeitsblatt wurde inzwischen geändert. Sende die Anfrage erneut.")
  }
  if (
    !Array.isArray(draft) ||
    draft.length === 0 ||
    draft.length > 20 ||
    (target.kind !== "worksheet" && draft.length !== 1)
  ) {
    throw invalidDraft()
  }
  const generated = draft.map(compileItem)
  const items = editor.content.items
  const anchor =
    target.kind === "replace" ? target.id : target.kind === "insert" ? target.beforeId : undefined
  const existing = items.children()
  if (anchor !== undefined && !existing.some(({ id }) => id === anchor)) {
    throw new Error("Das gewählte Element gibt es nicht mehr. Wähle eine neue Stelle aus.")
  }

  editor.batch(() => {
    for (const item of generated) items.insert(anchor, item)
    if (target.kind === "replace") items.remove(target.id)
    if (target.kind === "worksheet") {
      for (const { id } of existing) items.remove(id)
    }
  })
  return generated.length
}

function compileItem(value: unknown): ElementSnapshot {
  if (!isObject(value)) throw invalidDraft()
  if (value.type === "text" && Array.isArray(value.paragraphs) && value.paragraphs.length > 0) {
    return RichTextBlock.createSnapshot({ content: paragraphs(value.paragraphs) })
  }
  if (value.type === "fill-in-the-blank" && Array.isArray(value.parts)) {
    return FillInTheBlank.createSnapshot({ content: gapParagraph(value.parts) })
  }
  if (
    (value.type === "single-choice" || value.type === "multiple-choice") &&
    Array.isArray(value.options) &&
    value.options.length >= 2 &&
    value.options.length <= 8
  ) {
    const single = value.type === "single-choice"
    const correct = correctOptions(
      single ? [value.correctIndex] : value.correctIndices,
      value.options.length,
    )
    const block = single ? SingleChoice : MultipleChoice
    return block.createSnapshot({
      task: paragraphs([value.question]),
      options: value.options.map((option: unknown, index) => ({
        id: crypto.randomUUID(),
        text: readText(option),
        correct: correct.has(index),
      })),
    })
  }
  throw invalidDraft()
}

function correctOptions(indices: unknown, count: number): Set<number> {
  if (!Array.isArray(indices) || indices.length === 0) throw invalidDraft()
  const correct = new Set<number>()
  for (const index of indices) {
    if (
      typeof index !== "number" ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= count ||
      correct.has(index)
    ) {
      throw invalidDraft()
    }
    correct.add(index)
  }
  return correct
}

function gapParagraph(parts: readonly unknown[]): RichTextJSON {
  const content = parts.map((part): RichTextJSON => {
    if (!isObject(part)) throw invalidDraft()
    if ("gap" in part && !("text" in part)) {
      return {
        type: "text",
        text: readText(part.gap),
        marks: [{ type: "gap", attrs: { id: crypto.randomUUID() } }],
      }
    }
    if ("gap" in part || typeof part.text !== "string" || part.text === "") throw invalidDraft()
    return { type: "text", text: part.text }
  })
  if (!content.some((node) => node.marks?.length)) throw invalidDraft()
  return { type: "doc", content: [{ type: "paragraph", content }] }
}

function paragraphs(lines: readonly unknown[]): RichTextJSON {
  return {
    type: "doc",
    content: lines.map((line) => ({
      type: "paragraph",
      content: [{ type: "text", text: readText(line) }],
    })),
  }
}

function readText(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw invalidDraft()
  return value.trim()
}

function invalidDraft(): Error {
  return new Error("Die KI hat kein gültiges Arbeitsblatt-JSON geliefert. Versuche es erneut.")
}
