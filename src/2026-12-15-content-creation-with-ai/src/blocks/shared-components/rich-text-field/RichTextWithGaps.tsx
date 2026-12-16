import { hideGapSolutions, type GapRange } from "@editor/rich-text/gaps"
import { elementFromNode } from "prosekit/core"
import type { Node } from "prosekit/pm/model"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

import styles from "./RichTextField.module.css"

/** Render the normal rich-text structure with a React control in each gap. */
export function RichTextWithGaps({
  doc,
  gaps,
  renderGap,
}: {
  doc: Node
  gaps: readonly GapRange[]
  renderGap: (id: string, index: number) => ReactNode
}) {
  const host = useRef<HTMLDivElement>(null)
  const [slots, setSlots] = useState<{ id: string; element: HTMLElement }[]>([])

  useLayoutEffect(() => {
    const content = elementFromNode(hideGapSolutions(doc, gaps))
    const slots = Array.from(content.querySelectorAll<HTMLElement>("[data-gap-id]")).flatMap(
      (element) => {
        const id = element.dataset.gapId
        if (id === undefined) return []
        element.replaceChildren()
        return [{ id, element }]
      },
    )
    host.current?.replaceChildren(...content.childNodes)
    setSlots(slots)
  }, [doc, gaps])

  return (
    <div ref={host} className={styles.readOnly}>
      {slots.map(({ id, element }, index) => createPortal(renderGap(id, index), element, id))}
    </div>
  )
}
