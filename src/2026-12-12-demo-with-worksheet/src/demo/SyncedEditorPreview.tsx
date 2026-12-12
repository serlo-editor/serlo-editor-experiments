import { RotateCcw } from "lucide-react"
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react"

import { mapScrollPosition, type AnchorPair } from "./scroll-position"

export function SyncedEditorPreview({ children }: { children: [ReactNode, ReactNode] }) {
  const [previewVersion, setPreviewVersion] = useState(0)
  const authoring = useRef<HTMLElement>(null)
  const screen = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const learner = screen.current?.querySelector<HTMLElement>(".learner-content")
    if (authoring.current && learner) return syncScroll(authoring.current, learner)
  }, [previewVersion])

  return (
    <div className="app__workspace" data-scroll-sync>
      <section
        ref={authoring}
        className="app__authoring"
        aria-label="Inhalt bearbeiten"
        data-scroll-sync-pane
      >
        {children[0]}
      </section>
      <section className="app__preview" aria-label="Vorschau">
        <header className="app__preview-header">
          <h2 className="app__preview-title">Vorschau</h2>
          <button
            type="button"
            className="app__reset"
            aria-label="Vorschau zurücksetzen"
            title="Vorschau zurücksetzen"
            onClick={() => setPreviewVersion((version) => version + 1)}
          >
            <RotateCcw size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="app__device">
          <span className="app__device-button app__device-button--upper" aria-hidden="true" />
          <span className="app__device-button app__device-button--lower" aria-hidden="true" />
          <div ref={screen} className="app__screen">
            <Fragment key={previewVersion}>{children[1]}</Fragment>
          </div>
        </div>
      </section>
    </div>
  )
}

function syncScroll(first: HTMLElement, second: HTMLElement) {
  const panes: [HTMLElement, HTMLElement] = [first, second]
  const expected: [number | null, number | null] = [null, null]
  let observed = new Set<Element>()
  let anchors: [AnchorPair[], AnchorPair[]] | undefined
  let active: 0 | 1 = 0
  let frame = 0

  const resize = new ResizeObserver(invalidate)
  const mutations = new MutationObserver(invalidate)
  for (const pane of panes) {
    mutations.observe(pane, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["data-id", "style", "class"],
    })
  }

  function invalidate() {
    anchors = undefined
    schedule()
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync)
  }

  function sync() {
    frame = 0
    if (!anchors) {
      anchors = [measure(first, second), measure(second, first)]
      const elements = new Set<Element>(panes)
      for (const pane of panes) {
        for (const element of pane.querySelectorAll(":scope > *, [data-id]")) elements.add(element)
      }
      for (const element of observed) {
        if (!elements.has(element)) resize.unobserve(element)
      }
      for (const element of elements) {
        if (!observed.has(element)) resize.observe(element)
      }
      observed = elements
    }

    const targetIndex = active === 0 ? 1 : 0
    const target = panes[targetIndex]
    const next = mapScrollPosition(panes[active].scrollTop, anchors[active], maxScroll(target))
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
    mutations.disconnect()
    resize.disconnect()
  }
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
