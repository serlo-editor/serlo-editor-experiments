import { EditorMode } from "@editor/editor"
import {
  array,
  boolean,
  count,
  exercise,
  object,
  record,
  richText,
  string,
  type StoredValueOf,
} from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import { useId, useRef, useState, type DragEvent, type PointerEvent } from "react"

import { ExerciseBadge } from "../shared-components/exercise-badge/ExerciseBadge.tsx"
import {
  ExerciseComment,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { proseRichTextDefinition } from "../shared-components/rich-text-field/definition.ts"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { normalizeTextAnswer } from "../text-input/TextInput.tsx"

import styles from "./ImageDragAndDrop.module.css"

const answerSchema = object({ id: string(() => crypto.randomUUID()), text: string() })
const zoneSchema = object({
  id: string(() => crypto.randomUUID()),
  title: string(),
  x: count(),
  y: count(),
  width: count(),
  height: count(),
  answers: array(answerSchema),
})
const zonesSchema = array(zoneSchema, { defaultLength: 0 })
const distractorSchema = object({ id: string(() => crypto.randomUUID()), text: string() })
const distractorsSchema = array(distractorSchema, { defaultLength: 0 })
const taskSchema = richText({ definition: proseRichTextDefinition })
type Zone = {
  id: string
  title: string
  x: number
  y: number
  width: number
  height: number
  answers: readonly Chip[]
}
type Chip = { id: string; text: string }
type Placements = Readonly<Record<string, string>>
type Result = "Richtig" | "Falsch" | "Fehlt"
type Evaluation = { correct: boolean; results: ReadonlyMap<string, Result> }
const dragType = "application/x-serlo-image-chip"

function chipsFor(zones: readonly Zone[], distractors: readonly Chip[]): Chip[] {
  return [
    ...zones.flatMap((zone) => zone.answers.map(({ id, text }) => ({ id: `answer:${id}`, text }))),
    ...distractors.map(({ id, text }) => ({ id: `distractor:${id}`, text })),
  ].filter(({ text }) => normalizeTextAnswer(text) !== "")
}

export function validImagePlacements(
  zones: readonly Zone[],
  chips: readonly Chip[],
  placements: Placements,
): Placements {
  const zoneIds = new Set(zones.map(({ id }) => id))
  const chipIds = new Set(chips.map(({ id }) => id))
  return Object.fromEntries(
    Object.entries(placements).filter(
      ([chipId, zoneId]) => chipIds.has(chipId) && zoneIds.has(zoneId),
    ),
  )
}

export function evaluateImagePlacements(
  zones: readonly Zone[],
  chips: readonly Chip[],
  placements: Placements,
): Evaluation {
  const valid = validImagePlacements(zones, chips, placements)
  const actual = new Map<string, Map<string, number>>()
  for (const chip of chips) {
    const zoneId = valid[chip.id]
    if (!zoneId) continue
    const counts = actual.get(zoneId) ?? new Map<string, number>()
    const label = normalizeTextAnswer(chip.text)
    counts.set(label, (counts.get(label) ?? 0) + 1)
    actual.set(zoneId, counts)
  }
  const results = new Map(
    zones.map((zone) => {
      const expected = new Map<string, number>()
      for (const answer of zone.answers) {
        const label = normalizeTextAnswer(answer.text)
        if (label) expected.set(label, (expected.get(label) ?? 0) + 1)
      }
      const got = actual.get(zone.id) ?? new Map<string, number>()
      const correct =
        expected.size > 0 &&
        expected.size === got.size &&
        [...expected].every(([label, count]) => got.get(label) === count)
      return [zone.id, correct ? "Richtig" : got.size ? "Falsch" : "Fehlt"] as const
    }),
  )
  return {
    correct: zones.length > 0 && [...results.values()].every((result) => result === "Richtig"),
    results,
  }
}

export const ImageDragAndDrop = exercise({
  unit: {
    type: "image-drag-and-drop",
    fields: {
      task: taskSchema,
      image: string(),
      zonesVisible: boolean(),
      zones: zonesSchema,
      distractors: distractorsSchema,
    },
  },
  answer: { fields: { placements: record(string()) } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ zones, distractors }, { placements }) =>
    Object.keys(validImagePlacements(zones, chipsFor(zones, distractors), placements)).length > 0,
  prepareEvaluation:
    ({ zones, distractors }, { placements }) =>
    () =>
      evaluateImagePlacements(zones, chipsFor(zones, distractors), placements),
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent) return <Authoring unit={unit} />
    return (
      <Learner
        unit={unit}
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

type Unit = StoredValueOf<typeof ImageDragAndDrop>
type Rect = Pick<Zone, "x" | "y" | "width" | "height">
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
function zoneStyle(rect: Rect) {
  return {
    left: `${rect.x}%`,
    top: `${rect.y}%`,
    width: `${rect.width}%`,
    height: `${rect.height}%`,
  }
}

function Authoring({ unit }: { unit: Unit }) {
  const title = useId()
  const [selectedId, select] = useState<string>()
  const [draft, setDraft] = useState<Rect>()
  const gesture = useRef<{
    kind: "draw" | "move"
    id?: string
    startX: number
    startY: number
    rect: Rect
  }>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const zones = unit.zones.children()
  const selected = zones.find((zone) => zone.id.get() === selectedId)
  const point = (event: PointerEvent) => {
    const bounds = canvas.current!.getBoundingClientRect()
    return {
      x: clamp(((event.clientX - bounds.left) / bounds.width) * 100, 0, 100),
      y: clamp(((event.clientY - bounds.top) / bounds.height) * 100, 0, 100),
    }
  }
  function create(rect: Rect) {
    const id = crypto.randomUUID()
    unit.zones.insert(unit.zones.length, {
      id,
      title: "",
      ...rect,
      answers: [answerSchema.defaultValue()],
    })
    select(id)
  }
  function begin(event: PointerEvent, zone?: (typeof zones)[number]) {
    if (event.button !== 0) return
    event.stopPropagation()
    canvas.current?.setPointerCapture(event.pointerId)
    const p = point(event)
    if (zone) {
      const rect = zone.snapshot()
      select(rect.id)
      gesture.current = { kind: "move", id: rect.id, startX: p.x, startY: p.y, rect }
    } else {
      select(undefined)
      gesture.current = {
        kind: "draw",
        startX: p.x,
        startY: p.y,
        rect: { x: p.x, y: p.y, width: 0, height: 0 },
      }
    }
  }
  function move(event: PointerEvent) {
    const g = gesture.current
    if (!g) return
    const p = point(event)
    if (g.kind === "draw") {
      setDraft({
        x: Math.min(g.startX, p.x),
        y: Math.min(g.startY, p.y),
        width: Math.abs(p.x - g.startX),
        height: Math.abs(p.y - g.startY),
      })
    } else
      setDraft({
        ...g.rect,
        x: clamp(g.rect.x + p.x - g.startX, 0, 100 - g.rect.width),
        y: clamp(g.rect.y + p.y - g.startY, 0, 100 - g.rect.height),
      })
  }
  function finish() {
    const g = gesture.current
    if (g && draft) {
      if (g.kind === "draw" && draft.width >= 4 && draft.height >= 4)
        create({
          x: Math.round(draft.x),
          y: Math.round(draft.y),
          width: Math.round(draft.width),
          height: Math.round(draft.height),
        })
      if (g.kind === "move") {
        const zone = unit.zones.children().find((item) => item.id.get() === g.id)
        zone?.x.set(Math.round(draft.x))
        zone?.y.set(Math.round(draft.y))
      }
    }
    gesture.current = null
    setDraft(undefined)
  }
  return (
    <section aria-labelledby={title} className={styles.exercise}>
      <ExerciseBadge
        id={title}
        authoring
        label="Drag & Drop Bild"
        help="Lernende ziehen Antworten auf Zonen im Bild."
      />
      <h3>Aufgabenstellung</h3>
      <RichTextField value={unit.task} mode="edit" />
      <label className={styles.field}>
        Bild
        <span className={styles.hint}>
          Link zu einem Bild. Ohne Bild wird eine leere Fläche verwendet.
        </span>
        <input
          type="url"
          aria-label="Link zum Bild"
          placeholder="https://…"
          value={unit.image.get()}
          onChange={(event) => unit.image.set(event.currentTarget.value)}
        />
      </label>
      <h3>Ablagezonen</h3>
      <p className={styles.hint}>
        Ziehe auf der Fläche, um eine Zone anzulegen, oder verschiebe eine bestehende Zone. Mit
        „Zone hinzufügen“ und den Positionsfeldern geht es auch per Tastatur.
      </p>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={unit.zonesVisible.get()}
          onChange={(event) => unit.zonesVisible.set(event.currentTarget.checked)}
        />{" "}
        Zonen für Lernende sichtbar
      </label>
      <div
        ref={canvas}
        className={`${styles.canvas} ${styles.editorCanvas}`}
        onPointerDown={(event) => begin(event)}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={() => {
          gesture.current = null
          setDraft(undefined)
        }}
      >
        {unit.image.get() ? (
          <img className={styles.image} src={unit.image.get()} alt="" draggable={false} />
        ) : (
          <div className={styles.blank} />
        )}
        {zones.map((zone, index) => (
          <button
            key={zone.id.get()}
            type="button"
            className={styles.authorZone}
            data-selected={zone.id.get() === selectedId}
            style={zoneStyle(
              gesture.current?.id === zone.id.get() && draft ? draft : zone.snapshot(),
            )}
            onPointerDown={(event) => begin(event, zone)}
            onClick={() => select(zone.id.get())}
            aria-label={`Zone ${index + 1} ${zone.title.get()} bearbeiten`}
          >
            <span className={styles.zoneLabel}>
              {index + 1}
              {zone.title.get() ? ` · ${zone.title.get()}` : ""}
            </span>
          </button>
        ))}
        {gesture.current?.kind === "draw" && draft && (
          <div className={styles.draft} style={zoneStyle(draft)} />
        )}
      </div>
      <button
        type="button"
        className={styles.add}
        onClick={() => create({ x: 10, y: 10, width: 25, height: 20 })}
      >
        <Plus size={18} /> Zone hinzufügen
      </button>
      {selected ? (
        <div className={styles.panel} key={selected.id.get()}>
          <div className={styles.panelHeader}>
            <span className={styles.zoneNumber}>{zones.indexOf(selected) + 1}</span>
            <input
              aria-label="Titel der Zone"
              placeholder="Titel der Zone (optional)"
              value={selected.title.get()}
              onChange={(event) => selected.title.set(event.currentTarget.value)}
            />
            <button
              type="button"
              aria-label="Zone löschen"
              title="Zone löschen"
              onClick={() => {
                unit.zones.remove(zones.indexOf(selected))
                select(undefined)
              }}
            >
              <Trash2 size={18} />
            </button>
          </div>
          <div className={styles.coordinates}>
            {(["x", "y", "width", "height"] as const).map((field) => (
              <label key={field}>
                {{ x: "Links", y: "Oben", width: "Breite", height: "Höhe" }[field]} (%)
                <input
                  type="number"
                  min={field === "x" || field === "y" ? 0 : 4}
                  max={
                    field === "x"
                      ? 100 - selected.width.get()
                      : field === "y"
                        ? 100 - selected.height.get()
                        : field === "width"
                          ? 100 - selected.x.get()
                          : 100 - selected.y.get()
                  }
                  value={selected[field].get()}
                  onChange={(event) => {
                    const value = Number(event.currentTarget.value)
                    if (!Number.isFinite(value)) return
                    const minimum = field === "width" || field === "height" ? 4 : 0
                    const max =
                      field === "x"
                        ? 100 - selected.width.get()
                        : field === "y"
                          ? 100 - selected.height.get()
                          : field === "width"
                            ? 100 - selected.x.get()
                            : 100 - selected.y.get()
                    selected[field].set(Math.round(clamp(value, minimum, Math.max(minimum, max))))
                  }}
                />
              </label>
            ))}
          </div>
          <fieldset>
            <legend>Richtige Antworten</legend>
            <p className={styles.hint}>
              Alle Antworten werden in dieser Zone erwartet. Leere Antworten zählen nicht.
            </p>
            {selected.answers.map((answer, index) => (
              <label className={styles.row} key={answer.id.get()}>
                Antwort {index + 1}
                <input
                  value={answer.text.get()}
                  onChange={(event) => answer.text.set(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && answer.text.get().trim()) {
                      event.preventDefault()
                      selected.answers.insert(index + 1, answerSchema.defaultValue())
                    }
                  }}
                />
                <button
                  type="button"
                  aria-label={`Antwort ${index + 1} löschen`}
                  onClick={() => selected.answers.remove(index)}
                >
                  <Trash2 size={16} />
                </button>
              </label>
            ))}
            <button
              type="button"
              onClick={() =>
                selected.answers.insert(selected.answers.length, answerSchema.defaultValue())
              }
            >
              Neue Antwort hinzufügen
            </button>
          </fieldset>
        </div>
      ) : (
        <p className={styles.hint}>Wähle eine Zone aus, um ihre Antworten zu bearbeiten.</p>
      )}
      <fieldset className={styles.panel}>
        <legend>Zusätzliche Antworten</legend>
        <p className={styles.hint}>Diese Antworten passen in keine Zone.</p>
        {unit.distractors.map((item, index) => (
          <label className={styles.row} key={item.id.get()}>
            Zusätzliche Antwort {index + 1}
            <input
              value={item.text.get()}
              onChange={(event) => item.text.set(event.currentTarget.value)}
            />
            <button
              type="button"
              aria-label={`Zusätzliche Antwort ${index + 1} löschen`}
              onClick={() => unit.distractors.remove(index)}
            >
              <Trash2 size={16} />
            </button>
          </label>
        ))}
        <button
          type="button"
          onClick={() =>
            unit.distractors.insert(unit.distractors.length, distractorSchema.defaultValue())
          }
        >
          Neue zusätzliche Antwort hinzufügen
        </button>
      </fieldset>
    </section>
  )
}

function Learner({
  unit,
  placements,
  automaticFeedback,
  onChange,
  comment,
  startFeedback,
}: {
  unit: Unit
  placements: Placements
  automaticFeedback: Evaluation | undefined
  onChange: ((placements: Placements) => void) | undefined
  comment: StoredValueOf<typeof exerciseComment> | undefined
  startFeedback: (() => void) | undefined
}) {
  const title = useId()
  const [picked, setPicked] = useState<string>()
  const zones = unit.zones.snapshot()
  const chips = chipsFor(zones, unit.distractors.snapshot())
  const valid = validImagePlacements(zones, chips, placements)
  function place(chipId: string, zoneId?: string) {
    if (
      !onChange ||
      !chips.some(({ id }) => id === chipId) ||
      (zoneId && !zones.some(({ id }) => id === zoneId))
    )
      return
    const next = { ...valid }
    if (zoneId) next[chipId] = zoneId
    else delete next[chipId]
    onChange(next)
    setPicked(undefined)
  }
  function unplaceFromPool(event: DragEvent) {
    event.preventDefault()
    try {
      const payload: unknown = JSON.parse(event.dataTransfer.getData(dragType))
      if (
        typeof payload === "object" &&
        payload !== null &&
        "exerciseId" in payload &&
        "chipId" in payload &&
        payload.exerciseId === unit.id &&
        typeof payload.chipId === "string"
      )
        place(payload.chipId)
    } catch {
      /* Ignore unrelated drops. */
    }
  }
  function startDrag(event: DragEvent, chipId: string) {
    event.dataTransfer.setData(dragType, JSON.stringify({ exerciseId: unit.id, chipId }))
    event.dataTransfer.effectAllowed = "move"
  }
  function receive(event: DragEvent, zoneId: string) {
    event.preventDefault()
    try {
      const payload: unknown = JSON.parse(event.dataTransfer.getData(dragType))
      if (
        typeof payload === "object" &&
        payload !== null &&
        "exerciseId" in payload &&
        "chipId" in payload &&
        payload.exerciseId === unit.id &&
        typeof payload.chipId === "string"
      )
        place(payload.chipId, zoneId)
    } catch {
      /* Ignore unrelated drops. */
    }
  }
  return (
    <section aria-labelledby={title} className={styles.exercise}>
      <ExerciseBadge
        id={title}
        label="Drag & Drop Bild"
        help="Ziehe die Antworten auf die passenden Stellen."
      />
      <p className={styles.hint}>
        Wähle eine Antwort und danach eine Zone, oder ziehe sie dorthin. Entferne Antworten mit
        „Zurücklegen“.
      </p>
      {unit.task.getEditor().state.doc.textContent.trim() && (
        <div className={styles.prompt}>
          <RichTextField value={unit.task} mode="view" />
        </div>
      )}
      <div className={styles.canvas}>
        {unit.image.get() ? (
          <img className={styles.image} src={unit.image.get()} alt="" draggable={false} />
        ) : (
          <div className={styles.blank} />
        )}
        {zones.map((zone, index) => (
          <div
            key={zone.id}
            className={styles.target}
            data-visible={unit.zonesVisible.get()}
            data-targetable={Boolean(picked)}
            data-result={automaticFeedback?.results.get(zone.id)}
            style={zoneStyle(zone)}
            onDragOver={
              onChange
                ? (event) => {
                    if (event.dataTransfer.types.includes(dragType)) event.preventDefault()
                  }
                : undefined
            }
            onDrop={onChange ? (event) => receive(event, zone.id) : undefined}
          >
            <button
              type="button"
              disabled={!onChange}
              className={styles.targetButton}
              onClick={() => picked && place(picked, zone.id)}
              aria-label={`Zone ${index + 1}${zone.title ? `: ${zone.title}` : ""}`}
              aria-pressed={Boolean(picked)}
            >
              {unit.zonesVisible.get() && zone.title && (
                <span className={styles.targetTitle}>{zone.title}</span>
              )}
              {picked && <span className={styles.srOnly}>Antwort hier ablegen</span>}
            </button>
            {chips
              .filter(({ id }) => valid[id] === zone.id)
              .map((chip) => (
                <button
                  key={chip.id}
                  className={styles.placedChip}
                  type="button"
                  disabled={!onChange}
                  draggable={Boolean(onChange)}
                  onDragStart={(event) => startDrag(event, chip.id)}
                  onClick={() => place(chip.id)}
                  aria-label={`${chip.text} aus Zone ${index + 1} zurücklegen`}
                >
                  {chip.text}
                </button>
              ))}
          </div>
        ))}
      </div>
      <div
        role="group"
        aria-label="Antworten"
        className={styles.pool}
        onDragOver={
          onChange
            ? (event) => {
                if (event.dataTransfer.types.includes(dragType)) event.preventDefault()
              }
            : undefined
        }
        onDrop={onChange ? unplaceFromPool : undefined}
      >
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            hidden={Boolean(valid[chip.id])}
            disabled={!onChange}
            draggable={Boolean(onChange) && !valid[chip.id]}
            onDragStart={(event) => startDrag(event, chip.id)}
            aria-pressed={picked === chip.id}
            onClick={() => setPicked(picked === chip.id ? undefined : chip.id)}
          >
            {chip.text}
          </button>
        ))}
      </div>
      <p role="status">
        {automaticFeedback &&
          (automaticFeedback.correct
            ? "Genau richtig!"
            : "Deine Antworten sind noch nicht ganz richtig.")}
      </p>
      <ExerciseComment comment={comment} start={startFeedback} />
    </section>
  )
}
