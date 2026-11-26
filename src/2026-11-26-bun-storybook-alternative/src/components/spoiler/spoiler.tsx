import type { ReactNode } from "react"

export function Spoiler({
  title,
  children,
  initiallyOpen = false,
}: {
  title: string
  children: ReactNode
  initiallyOpen?: boolean
}) {
  return (
    <details className="spoiler" open={initiallyOpen}>
      <summary>{title}</summary>
      <div className="spoiler-body">{children}</div>
    </details>
  )
}
