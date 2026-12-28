import type { StoredValueOf } from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import { useId, useRef, useState, type KeyboardEvent } from "react"

import { chipSchema, type chipsSchema } from "../../common/definitions.ts"

import styles from "./ChipsField.module.css"

/** Answers as editable, removable tags, added through a small input. */
export function ChipsField({
  chips,
  label,
  hint,
  empty,
  inputLabel,
  placeholder,
  unique = false,
}: {
  chips: StoredValueOf<typeof chipsSchema>
  label: string
  hint: string
  empty: string
  inputLabel: string
  placeholder: string
  /** Ignores added answers that already exist. */
  unique?: boolean
}) {
  const inputId = useId()
  const addInput = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState("")

  function add() {
    const text = draft.trim()
    if (!text) return
    if (!unique || !chips.map((chip) => chip.text.get()).includes(text))
      chips.insert(chips.length, { ...chipSchema.defaultValue(), text })
    setDraft("")
  }

  function removeIfEmpty(id: string) {
    const index = chips.children().findIndex((chip) => chip.id === id)
    if (chips.children()[index]?.text.get().trim() === "") chips.remove(index)
  }

  return (
    <fieldset className={styles.answers}>
      <legend className={styles.fieldLabel}>{label}</legend>
      <p className={styles.hint}>{hint}</p>
      {chips.length ? (
        <ul className={styles.tags}>
          {chips.map((chip, index) => {
            const text = chip.text.get()
            return (
              <AnswerTag
                key={chip.id}
                label={`${inputLabel} ${index + 1}`}
                text={text}
                onChange={(text) => chip.text.set(text)}
                onBlur={() => removeIfEmpty(chip.id)}
                onEnter={() => addInput.current?.focus()}
                onRemove={() => chips.remove(index)}
              />
            )
          })}
        </ul>
      ) : (
        <p className={styles.empty}>{empty}</p>
      )}
      <label className={styles.addLabel} htmlFor={inputId}>
        Antwort hinzufügen
      </label>
      <div className={styles.addRow}>
        <input
          id={inputId}
          ref={addInput}
          aria-label={inputLabel}
          placeholder={placeholder}
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={runOnEnter(add)}
        />
        <button
          type="button"
          aria-label="Antwort hinzufügen"
          disabled={!draft.trim()}
          onClick={add}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>
    </fieldset>
  )
}

/** An editable, removable answer in a list. */
export function AnswerTag({
  label,
  text,
  onChange,
  onBlur,
  onEnter,
  onRemove,
}: {
  label: string
  text: string
  onChange: (text: string) => void
  onBlur: () => void
  onEnter: () => void
  onRemove: () => void
}) {
  return (
    <li className={styles.tag}>
      <input
        aria-label={label}
        // Sizes the tag in browsers without `field-sizing`.
        size={Math.max(text.length, 1)}
        value={text}
        onChange={(event) => onChange(event.currentTarget.value)}
        onBlur={onBlur}
        onKeyDown={runOnEnter(onEnter)}
      />
      <button
        type="button"
        aria-label={`${text} entfernen`}
        title={`${text} entfernen`}
        onClick={onRemove}
      >
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </li>
  )
}

function runOnEnter(run: () => void) {
  return (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return
    event.preventDefault()
    run()
  }
}
