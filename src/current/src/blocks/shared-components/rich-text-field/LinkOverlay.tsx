import {
  externalLinkAttributes,
  findLink,
  parseLink,
  removeLink,
  setLink,
} from "@editor/rich-text/link"
import { Check, ExternalLink, Pencil, Trash2 } from "lucide-react"
import type { Transaction } from "prosekit/pm/state"
import { useEditor as useProseKitEditor } from "prosekit/react"
import { type FocusEvent, useId, useLayoutEffect, useRef, useState } from "react"

import styles from "./LinkOverlay.module.css"

/** Shows the link at the selection, or a form to enter its URL while `editing`. */
export function LinkOverlay({
  editing,
  onEditingChange,
}: {
  editing: boolean
  onEditingChange: (editing: boolean) => void
}) {
  const editor = useProseKitEditor({ update: true })
  const overlay = useRef<HTMLDivElement>(null)
  const link = editor.mounted ? findLink(editor.state) : undefined
  const open = editor.mounted && (editing || link !== undefined)

  // shortcut: only follows editor updates, observe the field's size if resizing while open matters
  useLayoutEffect(() => {
    const field = overlay.current?.offsetParent
    if (!overlay.current || !field) return
    const { left, bottom } = editor.view.coordsAtPos(link?.from ?? editor.state.selection.from)
    const origin = field.getBoundingClientRect()
    overlay.current.style.setProperty("--link-x", `${left - origin.left}px`)
    overlay.current.style.setProperty("--link-y", `${bottom - origin.top}px`)
  })

  if (!open) return null

  return (
    <div ref={overlay} className={styles.overlay} role="group" aria-label="Link">
      {editing ? (
        <LinkForm
          href={link?.href ?? ""}
          onSave={(href) => apply(setLink(editor.state, href))}
          onCancel={() => {
            editor.focus()
            onEditingChange(false)
          }}
          onLeave={() => onEditingChange(false)}
        />
      ) : (
        link && (
          <LinkCard
            href={link.href}
            onEdit={() => onEditingChange(true)}
            onRemove={() => apply(removeLink(editor.state))}
          />
        )
      )}
    </div>
  )

  function apply(transaction: Transaction) {
    editor.view.dispatch(transaction)
    editor.focus()
    onEditingChange(false)
  }
}

function LinkCard({
  href,
  onEdit,
  onRemove,
}: {
  href: string
  onEdit: () => void
  onRemove: () => void
}) {
  return (
    <div className={styles.card}>
      <a href={parseLink(href) ?? undefined} title={href} {...externalLinkAttributes}>
        <ExternalLink size={16} aria-hidden="true" />
        <span>{href}</span>
      </a>
      <button type="button" title="Link bearbeiten" aria-label="Link bearbeiten" onClick={onEdit}>
        <Pencil size={16} aria-hidden="true" />
      </button>
      <button type="button" title="Link entfernen" aria-label="Link entfernen" onClick={onRemove}>
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

function LinkForm({
  href,
  onSave,
  onCancel,
  onLeave,
}: {
  href: string
  onSave: (href: string) => void
  onCancel: () => void
  onLeave: () => void
}) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const [invalid, setInvalid] = useState(false)

  return (
    // focusable, so that clicking its padding does not count as leaving it
    <form
      className={styles.form}
      tabIndex={-1}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const parsed = parseLink(input.current?.value.trim() ?? "")
        if (parsed) {
          onSave(parsed)
        } else {
          setInvalid(true)
          input.current?.focus()
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return
        event.preventDefault()
        onCancel()
      }}
      onBlur={(event: FocusEvent<HTMLFormElement>) => {
        // the focused element stays active when switching tabs, e.g. to copy the URL
        const switchedTab = document.activeElement === event.target
        if (!switchedTab && !event.currentTarget.contains(event.relatedTarget)) onLeave()
      }}
    >
      <label htmlFor={id}>Füge einen Link ein</label>
      <div className={styles.row}>
        <input
          ref={input}
          id={id}
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
          defaultValue={href}
          placeholder="https://…"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onFocus={(event) => event.target.select()}
          onChange={() => setInvalid(false)}
        />
        <button type="submit" title="Link übernehmen" aria-label="Link übernehmen">
          <Check size={16} aria-hidden="true" />
        </button>
      </div>
      {invalid && (
        <p id={`${id}-error`} role="alert">
          Das ist kein gültiger Link.
        </p>
      )}
    </form>
  )
}
