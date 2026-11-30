import { Ellipsis } from "lucide-react"
import { useCallback, useLayoutEffect, useRef, useState } from "react"

import { useToolbar, type ToolbarItem } from "./toolbar-context.tsx"

import styles from "./Toolbar.module.css"

export function Toolbar() {
  const { contribution, toolbarRef, clear } = useToolbar()
  const items = contribution?.items ?? []
  return (
    <div
      ref={toolbarRef}
      className={styles.toolbar}
      role="toolbar"
      aria-label="Werkzeuge"
      onBlurCapture={() =>
        queueMicrotask(() => {
          if (contribution && !toolbarRef.current?.contains(document.activeElement))
            clear(contribution.owner)
        })
      }
    >
      <ToolbarItems
        key={
          contribution ? `${contribution.owner}:${items.map((item) => item.id).join(":")}` : "empty"
        }
        items={items}
      />
    </div>
  )
}

function ToolbarItems({ items }: { items: ToolbarItem[] }) {
  const ordered = [
    ...items.filter((item) => item.side === "left"),
    ...items.filter((item) => item.side === "right"),
  ]
  const row = useRef<HTMLDivElement>(null)
  const widths = useRef<number[]>([])
  const [visibleCount, setVisibleCount] = useState(items.length)
  const [open, setOpen] = useState(false)

  const measure = useCallback(() => {
    const container = row.current
    if (!container) return
    const wrappers = container.parentElement?.querySelectorAll<HTMLElement>("[data-toolbar-index]")
    wrappers?.forEach((wrapper) => {
      const index = Number(wrapper.dataset.toolbarIndex)
      if (!wrapper.firstChild) widths.current[index] = 0
      else if (wrapper.getBoundingClientRect().width)
        widths.current[index] = wrapper.getBoundingClientRect().width
    })
    const available = container.clientWidth
    const active = ordered
      .map((_, index) => index)
      .filter((index) => (widths.current[index] ?? 0) > 0)
    let used = active.reduce((sum, index) => sum + (widths.current[index] ?? 0) + 8, 0)
    let count = ordered.length
    while (used > available && active.length) {
      const index = active.pop()!
      used -= (widths.current[index] ?? 0) + 8
      count = Math.min(count, index)
    }
    if (count < ordered.length) {
      used += 48 // overflow trigger and gap
      while (used > available && active.length) {
        const index = active.pop()!
        used -= (widths.current[index] ?? 0) + 8
        count = Math.min(count, index)
      }
    }
    setVisibleCount(count)
  }, [ordered.length])

  useLayoutEffect(() => {
    const container = row.current
    if (!container) return
    const observer = new ResizeObserver(measure)
    const mutations = new MutationObserver(measure)
    observer.observe(container)
    const wrappers = container.parentElement?.querySelectorAll<HTMLElement>("[data-toolbar-index]")
    wrappers?.forEach((wrapper) => {
      observer.observe(wrapper)
      mutations.observe(wrapper, { childList: true })
    })
    measure()
    return () => {
      observer.disconnect()
      mutations.disconnect()
    }
  }, [measure, visibleCount, open, items])

  const overflow = ordered
    .slice(visibleCount)
    .filter((_, index) => (widths.current[index + visibleCount] ?? 0) > 0)
  return (
    <div className={styles.row} ref={row}>
      <div className={styles.left}>
        {ordered.slice(0, visibleCount).map((item, index) =>
          item.side === "left" ? (
            <div data-toolbar-index={index} key={item.id} className={styles.item}>
              {item.element}
            </div>
          ) : null,
        )}
      </div>
      <div className={styles.right}>
        {ordered.slice(0, visibleCount).map((item, index) =>
          item.side === "right" ? (
            <div data-toolbar-index={index} key={item.id} className={styles.item}>
              {item.element}
            </div>
          ) : null,
        )}
        {overflow.length > 0 && (
          <details
            className={styles.overflow}
            open={open}
            onToggle={(event) => setOpen(event.currentTarget.open)}
          >
            <summary
              aria-label="Weitere Werkzeuge"
              title="Weitere Werkzeuge"
              onMouseDown={(event) => event.preventDefault()}
            >
              <Ellipsis size={20} aria-hidden="true" />
            </summary>
            <div className={styles.popover}>
              {ordered.slice(visibleCount).map((item, index) => (
                <div
                  data-toolbar-index={index + visibleCount}
                  key={item.id}
                  className={styles.item}
                >
                  {item.element}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  )
}
