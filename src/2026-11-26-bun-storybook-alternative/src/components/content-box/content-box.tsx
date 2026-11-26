import type { ReactNode } from "react"

export function ContentBox({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="content-box">
      <header className="content-box-header">
        {title && <strong>{title}</strong>}
        <span className="content-box-badge">★ Beispiel</span>
      </header>
      <div className="content-box-body">{children}</div>
    </section>
  )
}
