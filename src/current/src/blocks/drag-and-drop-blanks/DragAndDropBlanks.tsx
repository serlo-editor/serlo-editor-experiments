import { EditorMode } from "@editor/editor"
import { readGaps } from "@editor/rich-text/gaps"
import { array, exercise, object, record, string, type StoredValueOf } from "@editor/schema"
import { Plus, Trash2, Undo2 } from "lucide-react"
import { useId, useLayoutEffect, useMemo, useRef, useState, type DragEvent } from "react"

import {
  ExerciseComment,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { gapDocument, gapText } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { RichTextWithGaps } from "../shared-components/rich-text-field/RichTextWithGaps.tsx"
import { normalizeTextAnswer } from "../text-input/TextInput.tsx"

import styles from "./DragAndDropBlanks.module.css"

const distractor = object({ id: string(() => crypto.randomUUID()), text: string() })
const distractorsSchema = array(distractor, { defaultLength: 0 })
type Chip = { id: string; text: string }
type Placements = Readonly<Record<string, string>>
type Gap = { id: string; solution: string }
type GapResult = "Richtig" | "Falsch" | "Fehlt"
type Evaluation = { correct: boolean; results: ReadonlyMap<string, GapResult> }
const dragType = "application/x-serlo-gap-chip"

function chipsFor(gaps: readonly Gap[], distractors: readonly Chip[]): Chip[] {
  return [
    ...gaps.map(({ id, solution }) => ({ id: `gap:${id}`, text: solution })),
    ...distractors.map(({ id, text }) => ({ id: `distractor:${id}`, text })),
  ].filter(({ text }) => text.trim() !== "")
}

function validPlacements(
  gaps: readonly Gap[],
  chips: readonly Chip[],
  placements: Placements,
): Placements {
  const validIds = new Set(chips.map(({ id }) => id))
  const occupied = new Set<string>()
  const valid: Record<string, string> = {}
  for (const { id } of gaps) {
    const chipId = placements[id]
    if (chipId && validIds.has(chipId) && !occupied.has(chipId)) {
      valid[id] = chipId
      occupied.add(chipId)
    }
  }
  return valid
}

export function placeChip(
  gaps: readonly Gap[],
  chips: readonly Chip[],
  placements: Placements,
  gapId: string,
  chipId: string,
): Placements {
  const next = { ...validPlacements(gaps, chips, placements) }
  if (!gaps.some(({ id }) => id === gapId)) return next
  if (chipId && !chips.some(({ id }) => id === chipId)) return next
  for (const [id, placed] of Object.entries(next))
    if (id === gapId || placed === chipId) delete next[id]
  if (chipId) next[gapId] = chipId
  return next
}

export function evaluatePlacements(
  gaps: readonly Gap[],
  chips: readonly Chip[],
  placements: Placements,
): Evaluation {
  const valid = validPlacements(gaps, chips, placements)
  const chipTexts = new Map(chips.map(({ id, text }) => [id, text]))
  const results = new Map(
    gaps.map(({ id, solution }) => {
      const answer = normalizeTextAnswer(chipTexts.get(valid[id] ?? "") ?? "")
      return [
        id,
        answer === "" ? "Fehlt" : answer === normalizeTextAnswer(solution) ? "Richtig" : "Falsch",
      ] as const
    }),
  )
  return { correct: [...results.values()].every((result) => result === "Richtig"), results }
}

export const DragAndDropBlanks = exercise({
  unit: {
    type: "drag-and-drop-blanks",
    fields: { content: gapText, distractors: distractorsSchema },
  },
  answer: { fields: { placements: record(string()) } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ content, distractors }, { placements }) => {
    const gaps = readGaps(gapDocument(content))
    return Object.keys(validPlacements(gaps, chipsFor(gaps, distractors), placements)).length > 0
  },
  prepareEvaluation:
    ({ content, distractors }, { placements }) =>
    () => {
      const gaps = readGaps(gapDocument(content))
      return evaluatePlacements(gaps, chipsFor(gaps, distractors), placements)
    },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent)
      return <Authoring content={unit.content} distractors={unit.distractors} />

    return (
      <Learner
        exerciseId={unit.id}
        content={unit.content}
        distractors={unit.distractors.snapshot()}
        placements={answer?.placements ?? {}}
        automaticFeedback={automaticFeedback}
        onChange={setAnswer && ((placements) => setAnswer({ placements }))}
        comment={feedback?.comment}
        startFeedback={
          setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))
        }
      />
    )
  },
})

function Authoring({
  content,
  distractors,
}: {
  content: StoredValueOf<typeof gapText>
  distractors: StoredValueOf<typeof distractorsSchema>
}) {
  const title = useId()
  const focusIndex = useRef<number | null>(null)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const addButton = useRef<HTMLButtonElement>(null)
  const [removed, setRemoved] = useState<{ index: number; value: Chip }>()

  useLayoutEffect(() => {
    if (focusIndex.current === null) return
    ;(inputs.current[focusIndex.current] ?? addButton.current)?.focus()
    focusIndex.current = null
  })

  function insert(index: number, value = distractor.defaultValue()) {
    focusIndex.current = index
    distractors.insert(index, value)
  }

  function remove(index: number) {
    const item = distractors.children()[index]
    if (!item) return
    setRemoved({ index, value: item.snapshot() })
    focusIndex.current = index < distractors.length - 1 ? index : index - 1
    distractors.remove(index)
  }

  return (
    <section aria-labelledby={title}>
      <p className={styles.type} id={title}>
        Lückentext (Drag & Drop)
      </p>
      <p className={styles.hint}>Wähle Text innerhalb eines Absatzes aus und klicke auf „Lücke“.</p>
      <h3 className={styles.fieldLabel}>Lückentext bearbeiten</h3>
      <RichTextField value={content} mode="edit" label="Lückentext bearbeiten" />
      <fieldset className={styles.answers}>
        <legend className={styles.fieldLabel}>Zusätzliche Antworten</legend>
        <p className={styles.hint}>
          Diese Antworten passen in keine Lücke und werden mit den richtigen Antworten gemischt.
        </p>
        <ul className={styles.rows}>
          {distractors.map((item, index) => (
            <li className={styles.row} key={item.id.get()}>
              <input
                ref={(input) => {
                  inputs.current[index] = input
                }}
                aria-label={`Zusätzliche Antwort ${index + 1}`}
                value={item.text.get()}
                onChange={(event) => item.text.set(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing || event.repeat) return
                  if (event.key === "Enter" && event.currentTarget.value.trim()) {
                    event.preventDefault()
                    insert(index + 1)
                  } else if (event.key === "Backspace" && event.currentTarget.value === "") {
                    event.preventDefault()
                    remove(index)
                  }
                }}
              />
              <button
                type="button"
                aria-label={`Zusätzliche Antwort ${index + 1} löschen`}
                onClick={() => remove(index)}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <button type="button" ref={addButton} onClick={() => insert(distractors.length)}>
            <Plus size={20} aria-hidden="true" /> Neue zusätzliche Antwort hinzufügen
          </button>
          {removed && (
            <button
              type="button"
              onClick={() => {
                insert(Math.min(removed.index, distractors.length), removed.value)
                setRemoved(undefined)
              }}
            >
              Löschen rückgängig machen
            </button>
          )}
        </div>
      </fieldset>
    </section>
  )
}

function Learner({
  exerciseId,
  content,
  distractors,
  placements,
  automaticFeedback,
  onChange,
  comment,
  startFeedback,
}: {
  exerciseId: string
  content: StoredValueOf<typeof gapText>
  distractors: readonly Chip[]
  placements: Placements
  automaticFeedback: Evaluation | undefined
  onChange: ((placements: Placements) => void) | undefined
  comment: StoredValueOf<typeof exerciseComment> | undefined
  startFeedback: (() => void) | undefined
}) {
  const title = useId()
  const doc = content.getEditor().state.doc
  const gaps = useMemo(() => readGaps(doc), [doc])
  const chips = useMemo(() => chipsFor(gaps, distractors), [gaps, distractors])
  const valid = validPlacements(gaps, chips, placements)
  const occupied = new Set(Object.values(valid))

  function place(gapId: string, chipId: string) {
    onChange?.(placeChip(gaps, chips, valid, gapId, chipId))
  }

  function receive(event: DragEvent, gapId: string) {
    event.preventDefault()
    try {
      const payload: unknown = JSON.parse(event.dataTransfer.getData(dragType))
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("exerciseId" in payload) ||
        !("chipId" in payload)
      )
        return
      if (payload.exerciseId === exerciseId && typeof payload.chipId === "string")
        place(gapId, payload.chipId)
    } catch {
      /* Drops without our payload are ignored. */
    }
  }

  function startDrag(event: DragEvent, chipId: string) {
    event.dataTransfer.setData(dragType, JSON.stringify({ exerciseId, chipId }))
    event.dataTransfer.effectAllowed = "move"
  }

  return (
    <section aria-labelledby={title}>
      <p className={styles.pill} id={title}>
        Lückentext (Drag & Drop)
      </p>
      <p className={styles.hint}>
        Ziehe Antworten in die Lücken oder wähle sie direkt in einer Lücke aus. Ein Klick auf eine
        Antwort füllt die erste freie Lücke.
      </p>
      <div className={styles.prompt}>
        <RichTextWithGaps
          doc={doc}
          gaps={gaps}
          renderGap={(id, index) => {
            const selected = valid[id]
            const result = automaticFeedback?.results.get(id)
            const description = `${title}-result-${index}`
            return (
              <span
                className={styles.slot}
                data-result={result}
                onDragOver={
                  onChange
                    ? (event) => {
                        if (event.dataTransfer.types.includes(dragType)) event.preventDefault()
                      }
                    : undefined
                }
                onDrop={onChange ? (event) => receive(event, id) : undefined}
              >
                <select
                  aria-label={`Lücke ${index + 1}`}
                  aria-describedby={result ? description : undefined}
                  value={selected ?? ""}
                  disabled={!onChange}
                  onChange={(event) => place(id, event.currentTarget.value)}
                >
                  <option value="">Antwort wählen</option>
                  {chips.map((chip) => (
                    <option key={chip.id} value={chip.id}>
                      {chip.text}
                    </option>
                  ))}
                </select>
                {selected && onChange && (
                  <button
                    type="button"
                    className={styles.return}
                    aria-label={`Antwort aus Lücke ${index + 1} zurücklegen`}
                    draggable
                    onDragStart={(event) => startDrag(event, selected)}
                    onClick={() => place(id, "")}
                  >
                    <Undo2 size={16} aria-hidden="true" />
                  </button>
                )}
                {result && <small id={description}>{result}</small>}
              </span>
            )
          }}
        />
      </div>
      <div
        className={styles.pool}
        role="group"
        aria-label="Antworten"
        onDragOver={
          onChange
            ? (event) => {
                if (event.dataTransfer.types.includes(dragType)) event.preventDefault()
              }
            : undefined
        }
        onDrop={
          onChange
            ? (event) => {
                event.preventDefault()
                try {
                  const payload: unknown = JSON.parse(event.dataTransfer.getData(dragType))
                  if (
                    typeof payload !== "object" ||
                    payload === null ||
                    !("exerciseId" in payload) ||
                    !("chipId" in payload)
                  )
                    return
                  if (payload.exerciseId !== exerciseId || typeof payload.chipId !== "string")
                    return
                  const placed = Object.entries(valid).find(
                    ([, chipId]) => chipId === payload.chipId,
                  )
                  if (placed) place(placed[0], "")
                } catch {
                  /* Drops without our payload are ignored. */
                }
              }
            : undefined
        }
      >
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            className={styles.chip}
            hidden={occupied.has(chip.id)}
            draggable={Boolean(onChange) && !occupied.has(chip.id)}
            disabled={!onChange}
            onDragStart={(event) => startDrag(event, chip.id)}
            onClick={() => {
              const gap = gaps.find(({ id }) => !valid[id])
              if (gap) place(gap.id, chip.id)
            }}
          >
            {chip.text}
          </button>
        ))}
      </div>
      <p role="status" className={styles.result}>
        {automaticFeedback &&
          (automaticFeedback.correct
            ? "Genau richtig!"
            : "Deine Antworten sind noch nicht ganz richtig.")}
      </p>
      <ExerciseComment comment={comment} start={startFeedback} />
    </section>
  )
}
