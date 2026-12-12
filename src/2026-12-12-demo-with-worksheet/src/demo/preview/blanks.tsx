import clsx from "clsx"
import { useState } from "react"
import { createPortal } from "react-dom"

import { ExerciseBadge } from "../../editor/components/ExerciseBadge"
import type { DragAndDropBlanks, FillInTheBlank } from "../../editor/content"
import type { HandleOf } from "../../editor/schema/types"
import {
  CheckBar,
  ChipButton,
  ChipPool,
  dropTarget,
  type GapSlot,
  normalizeAnswer,
  PreviewRichText,
  useAnswerCheck,
  useShuffledChips,
} from "./shared"

export function FillInTheBlankPreview({ handle }: { handle: HandleOf<typeof FillInTheBlank> }) {
  const [gaps, setGaps] = useState<GapSlot[]>([])
  const [values, setValues] = useState<Readonly<Record<number, string>>>({})
  const isGapCorrect = (gap: GapSlot, index: number) =>
    normalizeAnswer(values[index] ?? "") === normalizeAnswer(gap.answer)
  const canCheck = Object.values(values).some((value) => value.trim())
  const { status, isChecked, check, reset } = useAnswerCheck(canCheck, gaps.every(isGapCorrect))

  return (
    <section className="exercise">
      <ExerciseBadge label="Lückentext" help="Tippe die richtigen Antworten in die Lücken." />
      <p className="exercise__instructions">Tippe die richtigen Antworten in die Lücken</p>
      <PreviewRichText handle={handle.field("content")} onGaps={setGaps} />
      {gaps.map((gap, index) =>
        createPortal(
          <input
            type="text"
            className={clsx(
              "preview-gap",
              isChecked && (isGapCorrect(gap, index) ? "is-correct" : "is-incorrect"),
            )}
            aria-label={`Lücke ${index + 1}`}
            autoComplete="off"
            readOnly={isChecked}
            value={values[index] ?? ""}
            onChange={(event) => {
              const value = event.currentTarget.value
              setValues((current) => ({ ...current, [index]: value }))
              reset()
            }}
          />,
          gap.element,
          String(index),
        ),
      )}
      <CheckBar
        status={status}
        canCheck={canCheck}
        onCheck={check}
        onRetry={() => {
          setValues({})
          reset()
        }}
      />
    </section>
  )
}

export function DragAndDropBlanksPreview({
  handle,
}: {
  handle: HandleOf<typeof DragAndDropBlanks>
}) {
  const [gaps, setGaps] = useState<GapSlot[]>([])
  /** which chip sits in which gap */
  const [placed, setPlaced] = useState<Readonly<Record<number, string>>>({})
  const chips = useShuffledChips(
    gaps.map((gap, index) => ({ id: `gap:${index}`, text: gap.answer })),
    handle.field("extraAnswers").snapshot(),
  )
  const chipById = (id: string | undefined) => chips.find((chip) => chip.id === id)
  const placedIds = new Set(Object.values(placed))
  const pool = chips.filter((chip) => !placedIds.has(chip.id))
  const isGapCorrect = (gap: GapSlot, index: number) =>
    normalizeAnswer(chipById(placed[index])?.text ?? "") === normalizeAnswer(gap.answer)
  const canCheck = placedIds.size > 0
  const { status, isChecked, check, reset } = useAnswerCheck(canCheck, gaps.every(isGapCorrect))

  function place(chipId: string, index: number) {
    setPlaced((current) => ({ ...withoutChip(current, chipId), [index]: chipId }))
    reset()
  }

  function unplace(chipId: string) {
    setPlaced((current) => withoutChip(current, chipId))
    reset()
  }

  /** tapping a chip fills the first empty gap, no dragging needed */
  function placeInFirstEmpty(chipId: string) {
    const index = gaps.findIndex((_, gapIndex) => !chipById(placed[gapIndex]))
    if (index !== -1) place(chipId, index)
  }

  return (
    <section className="exercise">
      <ExerciseBadge
        label="Lückentext (Drag & Drop)"
        help="Ziehe die richtigen Antworten in die Lücken."
      />
      <p className="exercise__instructions">Ziehe die richtigen Antworten in die Lücken</p>
      <PreviewRichText handle={handle.field("content")} onGaps={setGaps} />
      {gaps.map((gap, index) => {
        const chip = chipById(placed[index])
        return createPortal(
          <span
            className={clsx(
              "drop-slot",
              chip && "drop-slot--filled",
              isChecked && (isGapCorrect(gap, index) ? "is-correct" : "is-incorrect"),
            )}
            {...(isChecked ? {} : dropTarget(handle.id, (chipId) => place(chipId, index)))}
          >
            {chip ? (
              <ChipButton
                chip={chip}
                scope={handle.id}
                disabled={isChecked}
                onClick={() => unplace(chip.id)}
              />
            ) : null}
          </span>,
          gap.element,
          String(index),
        )
      })}
      <ChipPool
        chips={pool}
        scope={handle.id}
        disabled={isChecked}
        onTap={placeInFirstEmpty}
        onDrop={unplace}
      />
      <CheckBar
        status={status}
        canCheck={canCheck}
        onCheck={check}
        onRetry={() => {
          setPlaced({})
          reset()
        }}
      />
    </section>
  )
}

function withoutChip(placed: Readonly<Record<number, string>>, chipId: string) {
  const next: Record<number, string> = {}
  for (const [index, id] of Object.entries(placed)) if (id !== chipId) next[Number(index)] = id
  return next
}
