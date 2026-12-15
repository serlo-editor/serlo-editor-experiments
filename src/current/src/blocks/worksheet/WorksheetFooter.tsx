import { CheckCheck, RotateCcw } from "lucide-react"
import { useLayoutEffect, useRef } from "react"

import styles from "./WorksheetFooter.module.css"

export function WorksheetFooter({
  phase,
  canCheck,
  canEdit,
  onAction,
}: {
  phase: "answering" | "reviewing" | "failed"
  canCheck: boolean
  canEdit: boolean
  onAction(): void
}) {
  const reviewing = phase === "reviewing"
  const wasReviewing = useRef(reviewing)
  const action = useRef<HTMLButtonElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const footer = useRef<HTMLElement>(null)

  let message = ""
  if (phase === "failed")
    message = "Die Antworten konnten nicht überprüft werden. Versuche es erneut."
  else if (!canEdit) message = "Keine weiteren Überprüfungen möglich."
  else if (reviewing) message = "Deine Antworten wurden überprüft."

  useLayoutEffect(() => {
    if (wasReviewing.current === reviewing) return
    wasReviewing.current = reviewing
    if (action.current && !action.current.disabled) action.current.focus()
    else if (message) status.current?.focus()
    else footer.current?.focus()
  }, [message, reviewing])

  const ActionIcon = reviewing ? RotateCcw : CheckCheck

  return (
    <footer
      ref={footer}
      className={styles.footer}
      data-phase={phase}
      aria-label="Aufgaben überprüfen"
      tabIndex={-1}
    >
      <p className={styles.status} ref={status} role="status" tabIndex={-1}>
        {message}
      </p>
      {(!reviewing || canEdit) && (
        <button ref={action} type="button" disabled={!reviewing && !canCheck} onClick={onAction}>
          <ActionIcon size={20} aria-hidden="true" />
          {reviewing ? "Weiter bearbeiten" : "Überprüfen"}
        </button>
      )}
    </footer>
  )
}
