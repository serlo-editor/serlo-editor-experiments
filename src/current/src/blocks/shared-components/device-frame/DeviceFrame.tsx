import type { ReactNode, Ref } from "react"

import styles from "./DeviceFrame.module.css"

/** The phone learners' content is previewed in. Its content scrolls inside the screen. */
export function DeviceFrame({
  screenRef,
  children,
}: {
  screenRef?: Ref<HTMLDivElement>
  children: ReactNode
}) {
  return (
    <div className={styles.device}>
      <div
        ref={screenRef}
        className={styles.screen}
        role="region"
        aria-label="Lernvorschau"
        data-scroll-sync-pane
      >
        {children}
      </div>
    </div>
  )
}
