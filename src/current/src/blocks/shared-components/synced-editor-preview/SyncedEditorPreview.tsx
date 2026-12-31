import { RotateCcw } from "lucide-react"
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { ToastHostContext } from "../deletion-toast/DeletionToast.tsx"
import { mapScrollPosition, type AnchorPair } from "./scroll-position"

import styles from "./SyncedEditorPreview.module.css"

export function SyncedEditorPreview({ children }: { children: [ReactNode, ReactNode] }) {
  const [previewVersion, setPreviewVersion] = useState(0)
  const [toastHost, setToastHost] = useState<HTMLElement | null>(null)
  const authoring = useRef<HTMLElement>(null)
  const screen = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (authoring.current && screen.current) return syncScroll(authoring.current, screen.current)
  }, [])

  return (
    <div className={styles.syncedEditorPreview} data-scroll-sync>
      <div className={styles.workspace}>
        <section
          ref={authoring}
          className={styles.authoring}
          aria-label="Inhalt bearbeiten"
          data-scroll-sync-pane
        >
          <ToastHostContext value={toastHost}>{children[0]}</ToastHostContext>
        </section>
        <div ref={setToastHost} role="status" className={styles.toasts} />
        <section className={styles.preview} aria-label="Vorschau">
          <header className={styles.header}>
            <h2>Vorschau</h2>
            <button
              type="button"
              aria-label="Vorschau zurücksetzen"
              title="Vorschau zurücksetzen"
              onClick={() => setPreviewVersion((version) => version + 1)}
            >
              <RotateCcw size={20} aria-hidden="true" />
            </button>
          </header>
          <div className={styles.device}>
            <div
              ref={screen}
              className={styles.screen}
              role="region"
              aria-label="Lernvorschau"
              data-scroll-sync-pane
            >
              <Fragment key={previewVersion}>{children[1]}</Fragment>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

function syncScroll(first: HTMLElement, second: HTMLElement) {
  const panes: [HTMLElement, HTMLElement] = [first, second]
  const expected: [number | null, number | null] = [null, null]
  let active: 0 | 1 = 0
  let frame = 0

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync)
  }

  function sync() {
    frame = 0
    const targetIndex = active === 0 ? 1 : 0
    const source = panes[active]
    const target = panes[targetIndex]
    const targetMax = maxScroll(target)
    const next = mapScrollPosition(source.scrollTop, measure(source, target, targetMax), targetMax)
    if (Math.abs(next - target.scrollTop) > 0.5) {
      expected[targetIndex] = next
      target.scrollTop = next
    }
  }

  function onScroll(index: 0 | 1) {
    const position = expected[index]
    expected[index] = null
    if (position !== null && Math.abs(panes[index].scrollTop - position) <= 0.5) return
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
  }
}

function measure(source: HTMLElement, target: HTMLElement, targetMax: number): AnchorPair[] {
  const sourceMax = maxScroll(source)
  const targetById = new Map<string, Element>()
  for (const element of target.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id")
    if (id !== null && !targetById.has(id)) targetById.set(id, element)
  }

  const candidates: AnchorPair[] = []
  for (const element of source.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id")
    if (id === null) continue
    const match = targetById.get(id)
    if (!match) continue
    targetById.delete(id)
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
