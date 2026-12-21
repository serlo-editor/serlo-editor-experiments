import { Ellipsis, X } from "lucide-react"
import { useId, useLayoutEffect, useRef, type ReactNode } from "react"

import styles from "./Controls.module.css"

export function Actions({ label, children }: { label: string; children: ReactNode }) {
  const id = useId()
  const popover = useRef<HTMLDivElement>(null)
  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        aria-label={label}
        title={label}
        popoverTarget={id}
      >
        <Ellipsis size={19} aria-hidden="true" />
      </button>
      <div
        id={id}
        ref={popover}
        className={styles.popover}
        popover="auto"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("button"))
            popover.current?.hidePopover()
        }}
      >
        {children}
      </div>
    </>
  )
}

export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <div className={styles.heading}>
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className={styles.trigger}
          aria-label="Schließen"
          title="Schließen"
          onClick={close}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
