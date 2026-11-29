import type { ReactNode } from "react"

import styles from "./content-box.module.css"

export function ContentBox({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.box}>
      <header className={`${styles.header} ${title ? styles.withTitle : ""}`}>
        {title && <strong>{title}</strong>}
        <span className={styles.category}>
          <span aria-hidden="true">★</span> Beispiel
        </span>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
