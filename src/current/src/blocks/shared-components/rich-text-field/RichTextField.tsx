import "prosekit/basic/style.css"
import "./rich-content.css"
import { renderStaticRichText } from "@editor/rich-text/static"
import type { StoredRichText } from "@editor/schema/rich-text"
import { elementFromNode } from "prosekit/core"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEventHandler,
  type ReactNode,
  type Ref,
} from "react"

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

/** The text of the surrounding ProseKit editor, without the field and toolbar around it. */
export function EditableText({
  ref,
  label,
  autoFocus = false,
  singleLine = false,
  className = styles.content,
  onKeyDownCapture,
}: {
  ref?: Ref<HTMLElement>
  label: string
  autoFocus?: boolean
  singleLine?: boolean
  className?: string | undefined
  /** Runs before the editor handles the key. */
  onKeyDownCapture?: KeyboardEventHandler<HTMLElement>
}) {
  const host = useRef<HTMLDivElement>(null)
  useImperativeHandle(ref, () => host.current!, [])
  const editor = useProseKitEditor()
  // a later change must not mount the editor again
  const [focusOnMount] = useState(autoFocus)

  useLayoutEffect(() => {
    editor.mount(host.current)
    if (focusOnMount) host.current?.focus()
    return () => editor.unmount()
  }, [editor, focusOnMount])

  return (
    <div
      ref={host}
      className={className}
      role="textbox"
      aria-multiline={!singleLine}
      aria-label={label}
      data-rich-text="edit"
      onKeyDownCapture={onKeyDownCapture}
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
