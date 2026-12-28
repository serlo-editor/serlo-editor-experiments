import { findGap, setGapAlternatives } from "@editor/rich-text/gaps"
import { Plus } from "lucide-react"
import { useEditor as useProseKitEditor } from "prosekit/react"
import { useLayoutEffect, useRef } from "react"

import { AnswerTag } from "../chips-field/ChipsField.tsx"
import { FieldOverlay } from "./FieldOverlay.tsx"

import styles from "./GapOverlay.module.css"

/** Edits further correct answers of the gap at the selection. */
export function GapOverlay() {
  const editor = useProseKitEditor({ update: true })
  const list = useRef<HTMLUListElement>(null)
  const focusLast = useRef(false)
  const gap = editor.mounted ? findGap(editor.state) : undefined

  useLayoutEffect(() => {
    if (!focusLast.current) return
    focusLast.current = false
    focusTag(-1)
  })

  if (!gap) return null
  const { alternatives } = gap

  return (
    <FieldOverlay label="Weitere richtige Antworten" position={gap.from}>
      <div
        className={styles.answers}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return
          event.preventDefault()
          editor.focus()
        }}
      >
        {alternatives.length > 0 && (
          <ul ref={list}>
            {alternatives.map((text, index) => (
              <AnswerTag
                key={index}
                label={`Weitere richtige Antwort ${index + 1}`}
                text={text}
                onChange={(text) => save(alternatives.with(index, text))}
                onBlur={() => {
                  if (!text.trim()) save(alternatives.toSpliced(index, 1))
                }}
                onEnter={add}
                onRemove={() => {
                  save(alternatives.toSpliced(index, 1))
                  editor.focus()
                }}
              />
            ))}
          </ul>
        )}
        <button
          type="button"
          className={styles.add}
          // Keeps an empty tag from disappearing and moving the button before the click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={add}
        >
          <Plus size={16} aria-hidden="true" /> Weitere richtige Antwort
        </button>
      </div>
    </FieldOverlay>
  )

  function add() {
    const empty = alternatives.findIndex((text) => !text.trim())
    if (empty >= 0) return focusTag(empty)
    focusLast.current = true
    save([...alternatives, ""])
  }

  function save(alternatives: string[]) {
    editor.view.dispatch(setGapAlternatives(editor.state, alternatives))
  }

  function focusTag(index: number) {
    Array.from(list.current?.querySelectorAll("input") ?? [])
      .at(index)
      ?.focus()
  }
}
