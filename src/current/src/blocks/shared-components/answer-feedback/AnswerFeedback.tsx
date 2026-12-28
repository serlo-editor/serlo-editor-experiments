import type { StoredValueOf, string } from "@editor/schema"
import { MessageSquare, MessageSquareDot } from "lucide-react"
import { useId, useRef } from "react"

import styles from "./AnswerFeedback.module.css"

/** A button, styled by the surrounding row, to edit the feedback for one answer in a popover. */
export function AnswerFeedback({ value }: { value: StoredValueOf<ReturnType<typeof string>> }) {
  const id = useId()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const anchor = `--answer-feedback-${id.replaceAll(":", "")}`
  const label = "Feedback (optional)"
  const hasFeedback = value.get().trim() !== ""

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-description={hasFeedback ? "Feedback vorhanden" : undefined}
        title={label}
        popoverTarget={id}
        style={{ anchorName: anchor }}
      >
        {hasFeedback ? (
          <MessageSquareDot size={18} aria-hidden="true" className={styles.marked} />
        ) : (
          <MessageSquare size={18} aria-hidden="true" />
        )}
      </button>
      <div
        id={id}
        popover="auto"
        className={styles.popover}
        style={{ positionAnchor: anchor }}
        onToggle={(event) => {
          if (event.newState === "open") textarea.current?.focus()
        }}
      >
        <label>
          Optionales Feedback für diese Antwort
          <textarea
            ref={textarea}
            rows={3}
            value={value.get()}
            onChange={(event) => value.set(event.currentTarget.value)}
          />
        </label>
      </div>
    </>
  )
}
