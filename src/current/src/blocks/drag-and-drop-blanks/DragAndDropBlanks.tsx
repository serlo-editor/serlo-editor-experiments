import { EditorMode } from "@editor/editor"
import { readGaps } from "@editor/rich-text/gaps"
import { array, exercise, object, record, string, type StoredValueOf } from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import { useId, useMemo, useState, type DragEvent } from "react"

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
  const [draft, setDraft] = useState("")

  function add() {
    const text = draft.trim()
    if (!text) return
    if (!distractors.map((item) => item.text.get()).includes(text))
      distractors.insert(distractors.length, { id: crypto.randomUUID(), text })
    setDraft("")
  }

  return (
    <section aria-labelledby={title}>
      <p className={styles.type} id={title}>
        Lückentext (Drag & Drop)
        <span
          className={styles.help}
          role="img"
          aria-label="Markiere Wörter als Lücken. Lernende ziehen sie zurück in den Text."
          title="Markiere Wörter als Lücken. Lernende ziehen sie zurück in den Text."
        >
          ?
        </span>
      </p>
      <div className={styles.editorField}>
        <RichTextField value={content} mode="edit" label="Lückentext bearbeiten" />
      </div>
      <fieldset className={styles.answers}>
        <legend className={styles.fieldLabel}>Falsche Antworten</legend>
        <p className={styles.hint}>
          Zusätzliche Antworten, die in keine Lücke passen. Sie werden mit den richtigen Antworten
          gemischt angeboten.
        </p>
        {distractors.length ? (
          <ul className={styles.tags}>
            {distractors.map((item, index) => (
              <li className={styles.tag} key={item.id.get()}>
                {item.text.get()}
                <button
                  type="button"
                  aria-label={`${item.text.get()} entfernen`}
                  title={`${item.text.get()} entfernen`}
                  onClick={() => distractors.remove(index)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Noch keine falschen Antworten.</p>
        )}
        <label className={styles.addLabel} htmlFor={`${title}-answer`}>
          Antwort hinzufügen
        </label>
        <div className={styles.addRow}>
          <input
            id={`${title}-answer`}
            aria-label="Falsche Antwort"
            placeholder="Eine falsche Antwort"
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.key !== "Enter") return
              event.preventDefault()
              add()
            }}
          />
          <button
            type="button"
            aria-label="Antwort hinzufügen"
            disabled={!draft.trim()}
            onClick={add}
          >
            <Plus size={20} aria-hidden="true" />
          </button>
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
  const [seed] = useState(Math.random)
  const chips = useMemo(() => {
    const rank = (id: string) => {
      let hash = Math.floor(seed * 2 ** 31)
      for (const char of id)
        hash = (Math.imul(hash ^ char.charCodeAt(0), 2654435761) >>> 0) % 2 ** 31
      return hash
    }
    return chipsFor(gaps, distractors).sort((a, b) => rank(a.id) - rank(b.id))
  }, [gaps, distractors, seed])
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
        <span
          className={styles.help}
          role="img"
          aria-label="Ziehe die richtigen Antworten in die Lücken."
          title="Ziehe die richtigen Antworten in die Lücken."
        >
          ?
        </span>
      </p>
      <p className={styles.instructions}>Ziehe die richtigen Antworten in die Lücken</p>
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
                data-filled={selected ? "true" : undefined}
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
                {selected && (
                  <button
                    type="button"
                    className={styles.placed}
                    aria-label={`Antwort ${chips.find((chip) => chip.id === selected)?.text ?? ""} aus Lücke ${index + 1} zurücklegen`}
                    draggable={Boolean(onChange)}
                    disabled={!onChange}
                    onDragStart={(event) => startDrag(event, selected)}
                    onClick={() => place(id, "")}
                  >
                    {chips.find((chip) => chip.id === selected)?.text}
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
