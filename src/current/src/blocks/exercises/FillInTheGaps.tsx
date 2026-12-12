import { EditorMode } from "@editor/editor"
import { richTextDefinition } from "@editor/rich-text"
import { boolean, exercise, record, richText, string } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import type { ReactNode } from "react"

import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { ExerciseBadge } from "./shared.tsx"

import styles from "./Exercises.module.css"

export const FillInTheGaps = exercise({
  unit: {
    type: "fill-in-the-gaps",
    fields: {
      content: richText({
        definition: richTextDefinition.block({
          marks: { bold: true, italic: true, gap: true },
          blocks: { paragraph: true },
        }),
      }),
    },
  },
  answer: { fields: { values: record(string()) } },
  feedback: { fields: { results: record(boolean()) } },
  hasAnswer(unit, { values }) {
    return paragraphs(unit.content)
      .flat()
      .some((part) => part.gap && values[part.gap]?.trim())
  },
  grade(unit, { values }) {
    const results: Record<string, boolean> = {}
    for (const { gap, text } of paragraphs(unit.content).flat()) {
      if (gap) results[gap] = normalize(values[gap] ?? "") === normalize(text)
    }
    return { correct: Object.values(results).every(Boolean), details: { results } }
  },
  render({ unit, mode, answer, feedback, disabled, onAnswer }) {
    const editing = mode === EditorMode.EditingContent
    const values = answer?.values ?? {}
    let index = 0
    return (
      <>
        <ExerciseBadge
          label="Lückentext"
          editing={editing}
          help={
            editing
              ? "Markiere Wörter mit der Lücken-Funktion."
              : "Tippe die richtigen Antworten in die Lücken."
          }
        />
        {editing ? (
          <RichTextField label="Lückentext" value={unit.content} mode="edit" />
        ) : (
          <div className={styles.paragraphs}>
            {paragraphs(unit.content).map((parts, i) => (
              <p key={i}>
                {parts.map(({ gap, text, bold, italic }, j) => {
                  if (gap) {
                    index++
                    if (mode === EditorMode.ReadOnly) return <span key={j}>______</span>
                    const correct = feedback?.results[gap]
                    return (
                      <span key={gap}>
                        <input
                          className={styles.gap}
                          aria-label={`Lücke ${index}`}
                          autoComplete="off"
                          value={values[gap] ?? ""}
                          disabled={disabled}
                          data-correct={correct}
                          onChange={(event) =>
                            onAnswer({ values: { ...values, [gap]: event.currentTarget.value } })
                          }
                        />
                        {correct === undefined ? null : correct ? "✓" : "✗"}
                      </span>
                    )
                  }
                  let part: ReactNode = text
                  if (bold) part = <strong>{part}</strong>
                  if (italic) part = <em>{part}</em>
                  return <span key={j}>{part}</span>
                })}
              </p>
            ))}
          </div>
        )}
      </>
    )
  },
})

// A single gap can span multiple differently formatted text nodes.
function paragraphs(content: StoredRichText) {
  type Part = { text: string; gap: string | null; bold: boolean; italic: boolean }
  const paragraphs: Part[][] = []
  content.getEditor().state.doc.forEach((paragraph, offset) => {
    const parts: Part[] = []
    paragraph.forEach((node, position) => {
      const mark = node.marks.find((mark) => mark.type.name === "gap")
      const gap = mark ? `gap:${mark.attrs.id ?? offset + position}` : null
      const previous = parts.at(-1)
      if (gap && previous?.gap === gap) previous.text += node.textContent
      else
        parts.push({
          text: node.textContent,
          gap,
          bold: node.marks.some((mark) => mark.type.name === "bold"),
          italic: node.marks.some((mark) => mark.type.name === "italic"),
        })
    })
    paragraphs.push(parts)
  })
  return paragraphs
}

function normalize(text: string) {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase("de")
}
