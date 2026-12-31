import { createContext, use, useEffect, useRef } from "react"
import { createPortal } from "react-dom"

import styles from "./DeletionToast.module.css"

const visibleMs = 8000

/** The element at the bottom of the edit view that toasts render into. */
export const ToastHostContext = createContext<HTMLElement | null>(null)

/** Offers to undo the latest deletion. Each new `deleted` object restarts the timer. */
export function DeletionToast({
  deleted,
  onUndo,
  onDismiss,
}: {
  deleted: object
  onUndo: () => void
  onDismiss: (deleted: undefined) => void
}) {
  const host = use(ToastHostContext)
  const toast = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const timer = setInterval(() => {
      // Never pull the link away from someone about to use it.
      if (!toast.current?.matches(":hover, :focus-within")) onDismiss(undefined)
    }, visibleMs)
    return () => clearInterval(timer)
  }, [deleted, onDismiss])

  const content = (
    <p ref={toast} role={host ? undefined : "status"} className={styles.toast}>
      Antwort wurde gelöscht.{" "}
      <button type="button" onClick={onUndo}>
        Rückgängig machen
      </button>
    </p>
  )
  // Without an edit view around the block, undo stays available in place.
  return host ? createPortal(content, host) : content
}
