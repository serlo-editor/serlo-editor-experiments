import "prosekit/basic/style.css"
import "./rich-content.css"
import { renderStaticRichText } from "@editor/rich-text/static"
import type { StoredRichText } from "@editor/schema/rich-text"
import { elementFromNode } from "prosekit/core"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { LinkOverlay } from "./LinkOverlay.tsx"
import { Toolbar } from "./Toolbar.tsx"

import styles from "./RichTextField.module.css"

export function RichTextField({
  value,
  mode,
  label = "Text bearbeiten",
  autoFocus = false,
  children,
}: {
  value: StoredRichText
  mode: "edit" | "view"
  label?: string
  autoFocus?: boolean
  /** Overlays with access to the ProseKit editor while editing. */
  children?: ReactNode
}) {
  const [editingLink, setEditingLink] = useState(false)
  if (mode === "view") return <ReadOnlyText value={value} />

  return (
    <ProseKit editor={value.getEditor()}>
      <div className={styles.field}>
        <Toolbar onEditLink={() => setEditingLink(true)} />
        <EditableText label={label} autoFocus={autoFocus} />
        <LinkOverlay editing={editingLink} onEditingChange={setEditingLink} />
        {children}
      </div>
    </ProseKit>
  )
}

function EditableText({ label, autoFocus }: { label: string; autoFocus: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = useProseKitEditor()

  useLayoutEffect(() => {
    editor.mount(host.current)
    if (autoFocus) host.current?.focus()
    return () => editor.unmount()
  }, [editor, autoFocus])

  return (
    <div
      ref={host}
      className={styles.content}
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      data-rich-text="edit"
    />
  )
}

function ReadOnlyText({ value }: { value: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const { doc } = value.getEditor().state

  useLayoutEffect(() => {
    const content = elementFromNode(doc)
    renderStaticRichText(content)
    host.current?.replaceChildren(...content.childNodes)
  }, [doc])

  return <div ref={host} className={styles.readOnly} data-rich-text="view" />
}
