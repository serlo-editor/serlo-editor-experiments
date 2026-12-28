import { useEditor as useProseKitEditor } from "prosekit/react"
import { useLayoutEffect, useRef, type ReactNode } from "react"

import styles from "./FieldOverlay.module.css"

/** Floats below a document position of the surrounding rich-text field. */
export function FieldOverlay({
  label,
  position,
  children,
}: {
  label: string
  position: number
  children: ReactNode
}) {
  const editor = useProseKitEditor()
  const overlay = useRef<HTMLDivElement>(null)

  // shortcut: only follows editor updates, observe the field's size if resizing while open matters
  useLayoutEffect(() => {
    const field = overlay.current?.offsetParent
    if (!overlay.current || !field) return
    const { left, bottom } = editor.view.coordsAtPos(position)
    const origin = field.getBoundingClientRect()
    overlay.current.style.setProperty("--overlay-x", `${left - origin.left}px`)
    overlay.current.style.setProperty("--overlay-y", `${bottom - origin.top}px`)
  })

  return (
    // focusable, as clicks on its padding, or on any button in Safari, would otherwise blur the field
    <div ref={overlay} className={styles.overlay} role="group" aria-label={label} tabIndex={-1}>
      {children}
    </div>
  )
}
