import type { ReactNode } from "react"

import styles from "./ToolbarButton.module.css"

export interface ToolbarButtonProps {
  icon: ReactNode
  label: string
  active?: boolean
  onClick: () => void
}

export function ToolbarButton({ icon, label, active, onClick }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      title={label}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {icon}
    </button>
  )
}
