import clsx from "clsx"
import { CheckCheck, RotateCcw } from "lucide-react"
import { DOMSerializer } from "prosekit/pm/model"
import {
  createContext,
  type DragEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react"

import { renderStaticRichText } from "../../editor/rich-text"
import type { RichTextHandle } from "../../editor/schema/rich-text"
import { WorksheetPhase } from "./worksheet"

type AnswerStatus = "unchecked" | "correct" | "incorrect"
export type CheckStatus = AnswerStatus | "submitted"

export function useAnswerCheck(canCheck: boolean, isCorrect: boolean) {
  const [checked, setChecked] = useState(false)
  const phase = useContext(WorksheetPhase)
  const isChecked = phase === "review" || (phase === null && checked)
  const status: AnswerStatus =
    !isChecked || !canCheck ? "unchecked" : isCorrect ? "correct" : "incorrect"
  return { status, isChecked, check: () => setChecked(true), reset: () => setChecked(false) }
}

/** a gap of the text, replaced by an empty element learners fill */
export interface GapSlot {
  answer: string
  element: HTMLElement
}

/** one draggable answer, correct ones and decoys alike */
interface Chip {
  id: string
  text: string
}

export function PreviewRichText({
  handle,
  inline = false,
  onGaps,
}: {
  handle: RichTextHandle
  inline?: boolean
  /** receives empty slots in place of the gaps, to render inputs or drop zones into */
  onGaps?: (gaps: GapSlot[]) => void
}) {
  const ref = useRef<HTMLElement>(null)
  const setHost = useCallback((element: HTMLElement | null) => {
    ref.current = element
  }, [])
  const HTMLTag = inline ? "span" : "div"
  const schema = handle.getEditor().schema
  const content = JSON.stringify(handle.snapshot())

  useEffect(() => {
    const fragment = DOMSerializer.fromSchema(schema).serializeFragment(
      schema.nodeFromJSON(JSON.parse(content)).content,
    )
    const gaps = Array.from(fragment.querySelectorAll<HTMLElement>(".gap-mark"), (gap) => {
      const slot = document.createElement("span")
      const answer = gap.textContent ?? ""
      gap.replaceWith(slot)
      return { answer, element: slot }
    })
    renderStaticRichText(fragment)
    ref.current?.replaceChildren(fragment)
    onGaps?.(gaps)
  }, [content, schema, onGaps])

  // Keep serialized DOM and learner answers outside React's editable content tree.
  return <HTMLTag ref={setHost} className="preview-rich-text" />
}

/** Task text of an exercise, hidden while it is still empty. */
export function PreviewTask({ handle }: { handle: RichTextHandle }) {
  // a task can consist of an image or a formula alone, so check the structure, not the text
  const { doc } = handle.getEditor().state
  if (doc.childCount === 1 && doc.firstChild?.content.size === 0) return null
  return (
    <div className="exercise__prompt">
      <PreviewRichText handle={handle} />
    </div>
  )
}

/**
 * Lets a container learn how learners did on exercises inside it, e.g. an interactive video
 * waiting for its tasks. Every exercise reports through its `CheckBar`.
 */
export const CheckStatusListener = createContext<(status: CheckStatus) => void>(() => {})

export function CheckBar({
  status,
  canCheck,
  hasAnswer = canCheck,
  onCheck,
  onRetry,
  checkLabel = "Überprüfen",
}: { canCheck: boolean; hasAnswer?: boolean; onCheck: () => void; checkLabel?: string } & (
  | { status: AnswerStatus; onRetry: () => void }
  | { status: "unchecked" | "submitted"; onRetry?: never }
)) {
  const report = useContext(CheckStatusListener)
  const phase = useContext(WorksheetPhase)
  useEffect(() => report(status), [report, status])

  if (phase !== null) {
    if (phase === "answering") return null
    const result = canCheck ? status : "unchecked"
    const feedback: Record<CheckStatus, string> = {
      unchecked: hasAnswer ? "Antwort noch nicht vollständig." : "Noch nicht beantwortet.",
      correct: "✓ Genau richtig!",
      incorrect: "✗ Das stimmt leider noch nicht ganz.",
      submitted: "✓ Danke für deine Antwort!",
    }
    return (
      <p className={`worksheet__feedback worksheet__feedback--${result}`} role="status">
        {feedback[result]}
      </p>
    )
  }

  return (
    <div className={`check-bar check-bar--${status}`}>
      {status !== "unchecked" ? (
        <p className="check-bar__message" role="status">
          {status === "correct" && "🥳 Genau richtig!"}
          {status === "submitted" && "🥳 Danke für deine Antwort!"}
          {status === "incorrect" && "🐸 Das stimmt leider noch nicht ganz."}
        </p>
      ) : null}
      {status === "unchecked" ? (
        <button type="button" className="check-bar__button" disabled={!canCheck} onClick={onCheck}>
          <CheckCheck aria-hidden="true" />
          {checkLabel}
        </button>
      ) : null}
      {status === "incorrect" ? (
        <button type="button" className="check-bar__button" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Nochmal probieren
        </button>
      ) : null}
    </div>
  )
}

export function ChipPool({
  chips,
  scope,
  disabled,
  pickedId,
  onTap,
  onDrop,
}: {
  chips: Chip[]
  scope: string
  disabled: boolean
  pickedId?: string | null
  onTap: (chipId: string) => void
  /** chips dropped on the pool leave their target */
  onDrop: (chipId: string) => void
}) {
  return (
    <div className="chip-pool" aria-label="Antworten" {...dropTarget(scope, onDrop)}>
      {chips.map((chip) => (
        <ChipButton
          key={chip.id}
          chip={chip}
          scope={scope}
          disabled={disabled}
          isPicked={chip.id === pickedId}
          onClick={() => onTap(chip.id)}
        />
      ))}
    </div>
  )
}

export function ChipButton({
  chip,
  scope,
  disabled,
  isPicked = false,
  onClick,
}: {
  chip: Chip
  scope: string
  disabled: boolean
  isPicked?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={clsx("chip", isPicked && "chip--picked")}
      draggable={!disabled}
      disabled={disabled}
      aria-pressed={isPicked}
      onDragStart={(event) =>
        event.dataTransfer.setData("application/x-serlo-chip", `${scope}\n${chip.id}`)
      }
      onClick={(event) => {
        // chips inside drop targets must not trigger the target's own click
        event.stopPropagation()
        onClick()
      }}
    >
      {chip.text}
    </button>
  )
}

/** Props making an element accept dropped chips. */
export function dropTarget(scope: string, onDrop: (chipId: string) => void) {
  return {
    onDragOver: (event: DragEvent) => event.preventDefault(),
    onDrop: (event: DragEvent) => {
      event.preventDefault()
      event.stopPropagation()
      const payload = event.dataTransfer.getData("application/x-serlo-chip")
      if (payload.startsWith(`${scope}\n`)) {
        const chipId = payload.slice(scope.length + 1)
        if (chipId) onDrop(chipId)
      }
    },
  }
}

export function plainText(handle: RichTextHandle) {
  return handle.getEditor().state.doc.textContent
}

/** whitespace and case are irrelevant when comparing learner input */
export function normalizeAnswer(text: string) {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase("de")
}

/** Stable order per preview session, so chips do not jump around while answering. */
export function useShuffledChips(answers: Chip[], extraAnswers: readonly string[]) {
  const [seed] = useState(Math.random)
  const chips = [...answers, ...extraAnswers.map((text, index) => ({ id: `extra:${index}`, text }))]
  const rank = (id: string) => {
    let hash = Math.floor(seed * 2 ** 31)
    for (const char of id) hash = (Math.imul(hash ^ char.charCodeAt(0), 2654435761) >>> 0) % 2 ** 31
    return hash
  }
  return chips.filter((chip) => chip.text.trim()).sort((a, b) => rank(a.id) - rank(b.id))
}
