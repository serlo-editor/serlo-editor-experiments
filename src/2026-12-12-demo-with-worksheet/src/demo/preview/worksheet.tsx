import { CheckCheck, Pencil } from "lucide-react"
import { createContext, useState, type ReactNode } from "react"

import {
  sortedWorksheetItems,
  type WorksheetChild,
  type WorksheetHandle,
} from "../../editor/content"

/** Present only while rendering children of a worksheet. Learner state stays local. */
export const WorksheetPhase = createContext<"answering" | "review" | null>(null)

export function WorksheetPreview({
  handle,
  renderChild,
}: {
  handle: WorksheetHandle
  renderChild: (child: WorksheetChild) => ReactNode
}) {
  const [review, setReview] = useState(false)
  const items = sortedWorksheetItems(handle.field("items"))
  const hasExercise = items.some((item) => {
    const child = item.field("child")
    return (
      child.type !== "text" &&
      (child.type !== "interactive-video" || child.field("marks").length > 0)
    )
  })

  return (
    <div className="worksheet worksheet--preview">
      <WorksheetPhase value={review ? "review" : "answering"}>
        {items.length === 0 ? <p>Dieses Arbeitsblatt ist noch leer.</p> : null}
        {items.map((item) => {
          const child = item.field("child")
          return (
            <div key={child.id} className="worksheet__preview-item" data-id={child.id}>
              {renderChild(child)}
            </div>
          )
        })}
      </WorksheetPhase>
      {hasExercise ? (
        <div className="check-bar">
          <button type="button" className="check-bar__button" onClick={() => setReview(!review)}>
            {review ? <Pencil aria-hidden="true" /> : <CheckCheck aria-hidden="true" />}
            {review ? "Antworten bearbeiten" : "Überprüfen"}
          </button>
        </div>
      ) : null}
    </div>
  )
}
