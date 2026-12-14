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

  useLayoutEffect(() => {
    if (wasReviewing.current === reviewing) return
    wasReviewing.current = reviewing
    if (action.current && !action.current.disabled) action.current.focus()
    else status.current?.focus()
  }, [reviewing])

  let message = ""
  if (phase === "failed")
    message = "Die Antworten konnten nicht überprüft werden. Versuche es erneut."
  else if (!canEdit) message = "Keine weiteren Überprüfungen möglich."
  else if (reviewing) message = "Deine Antworten wurden überprüft."
  else if (!canCheck) message = "Bearbeite eine Aufgabe, um deine Antwort zu überprüfen."

  return (
    <footer className={styles.footer} data-reviewing={reviewing}>
      <p className={styles.status} ref={status} role="status" tabIndex={-1}>
        {message}
      </p>
      {(!reviewing || canEdit) && (
        <button ref={action} type="button" disabled={!reviewing && !canCheck} onClick={onAction}>
          {reviewing ? "Weiter bearbeiten" : "Überprüfen"}
        </button>
      )}
    </footer>
  )
}
