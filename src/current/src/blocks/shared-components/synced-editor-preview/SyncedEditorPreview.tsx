import { Columns2, Pen, Tablet, type LucideIcon } from "lucide-react"
import { useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { mapScrollPosition, type AnchorPair } from "./scroll-position"

import styles from "./SyncedEditorPreview.module.css"

type Mode = "edit" | "both" | "preview"

const modes: { mode: Mode; label: string; icon: LucideIcon }[] = [
  { mode: "edit", label: "Edit only", icon: Pen },
  { mode: "both", label: "Edit and preview", icon: Columns2 },
  { mode: "preview", label: "Preview only", icon: Tablet },
]

export function SyncedEditorPreview({ children }: { children: [ReactNode, ReactNode] }) {
  const [mode, setMode] = useState<Mode>("both")
  const left = useRef<HTMLDivElement>(null)
  const right = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const panes = [left.current, right.current]
    if (!panes[0] || !panes[1]) return
    const [first, second] = panes
    const cached: [AnchorPair[], AnchorPair[]] = [[], []]
    const expected: [number | null, number | null] = [null, null]
    const observed = new Set<Element>()
    let active = 0
    let dirty = true
    let frame = 0

    const resize = new ResizeObserver(() => invalidate())
    const mutations = new MutationObserver(() => invalidate())
    for (const pane of [first, second]) {
      mutations.observe(pane, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["data-id", "style", "class"],
      })
    }

    function invalidate() {
      dirty = true
      schedule()
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync)
    }

    function sync() {
      frame = 0
      if (dirty) {
        cached[0] = measure(first, second)
        cached[1] = measure(second, first)
        dirty = false

        const elements = new Set<Element>([
          first,
          second,
          ...first.querySelectorAll("[data-id]"),
          ...second.querySelectorAll("[data-id]"),
          ...first.children,
          ...second.children,
        ])
        for (const element of observed) {
          if (!elements.has(element)) {
            resize.unobserve(element)
            observed.delete(element)
          }
        }
        for (const element of elements) {
          if (!observed.has(element)) {
            resize.observe(element)
            observed.add(element)
          }
        }
      }

      const source = active === 0 ? first : second
      const target = active === 0 ? second : first
      const targetIndex = active === 0 ? 1 : 0
      const targetMax = maxScroll(target)
      const next = mapScrollPosition(
        source.scrollTop,
        active === 0 ? cached[0] : cached[1],
        targetMax,
      )
      if (Math.abs(next - target.scrollTop) > 0.5) {
        expected[targetIndex] = next
        target.scrollTop = next
      }
    }

    function onScroll(index: 0 | 1) {
      const pane = index === 0 ? first : second
      if (expected[index] !== null && Math.abs(pane.scrollTop - expected[index]) <= 0.5) {
        expected[index] = null
        return
      }
      expected[index] = null
      active = index
      schedule()
    }

    const onFirstScroll = () => onScroll(0)
    const onSecondScroll = () => onScroll(1)
    first.addEventListener("scroll", onFirstScroll)
    second.addEventListener("scroll", onSecondScroll)
    schedule()

    return () => {
      cancelAnimationFrame(frame)
      first.removeEventListener("scroll", onFirstScroll)
      second.removeEventListener("scroll", onSecondScroll)
      mutations.disconnect()
      resize.disconnect()
    }
  }, [])

  return (
    <div className={styles.syncedEditorPreview} data-scroll-sync>
      <div className={styles.toolbar} role="group" aria-label="Visible panes">
        {modes.map(({ mode: option, label, icon: Icon }) => (
          <button
            key={option}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={mode === option}
            onClick={() => setMode(option)}
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className={styles.frames} data-mode={mode}>
        <div className={styles.frame} data-scroll-sync-frame hidden={mode === "preview"}>
          <div ref={left} className={styles.pane} data-scroll-sync-pane>
            {children[0]}
          </div>
        </div>
        <div
          className={`${styles.frame} ${styles.preview}`}
          data-scroll-sync-frame
          hidden={mode === "edit"}
        >
          <div className={styles.previewHeader}>
            <h2>Vorschau</h2>
          </div>
          <div className={styles.device}>
            <div className={styles.screen}>
              <div ref={right} className={styles.pane} data-scroll-sync-pane>
                {children[1]}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function measure(source: HTMLElement, target: HTMLElement): AnchorPair[] {
  const sourceMax = maxScroll(source)
  const targetMax = maxScroll(target)
  const targetById = new Map<string, Element>()
  for (const element of target.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id")
    if (id !== null && !targetById.has(id)) targetById.set(id, element)
  }

  const candidates: AnchorPair[] = []
  const seen = new Set<string>()
  for (const element of source.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id")
    if (id === null || seen.has(id)) continue
    seen.add(id)
    const match = targetById.get(id)
    if (!match) continue
    candidates.push({
      source: position(element, source, sourceMax),
      target: position(match, target, targetMax),
    })
  }
  candidates.sort((a, b) => a.source - b.source)

  // Duplicate positions and reordered anchors cannot define invertible intervals.
  let previous: AnchorPair = { source: 0, target: 0 }
  const pairs: AnchorPair[] = [previous]
  for (const pair of candidates) {
    if (
      pair.source > previous.source &&
      pair.source < sourceMax &&
      pair.target >= previous.target &&
      pair.target <= targetMax
    ) {
      pairs.push(pair)
      previous = pair
    }
  }
  pairs.push({ source: sourceMax, target: targetMax })
  return pairs
}

function position(element: Element, pane: HTMLElement, max: number): number {
  const offset =
    element.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop
  return Math.max(0, Math.min(max, offset))
}

function maxScroll(pane: HTMLElement): number {
  return Math.max(0, pane.scrollHeight - pane.clientHeight)
}
