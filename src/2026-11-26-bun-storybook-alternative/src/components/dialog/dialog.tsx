import { useEffect, useRef, useState, type ReactNode } from "react"

export function Dialog({
  title,
  children,
  initiallyOpen = false,
}: {
  title: string
  children: ReactNode
  initiallyOpen?: boolean
}) {
  const [open, setOpen] = useState(initiallyOpen)
  const element = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) element.current?.showModal()
    else element.current?.close()
  }, [open])

  return (
    <>
      <button onClick={() => setOpen(true)}>Open {title}</button>
      <dialog ref={element} onClose={() => setOpen(false)}>
        <h3>{title}</h3>
        {children}
        <button onClick={() => setOpen(false)}>Close</button>
      </dialog>
    </>
  )
}
