import { Plus, Trash2 } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"

import { ExerciseBadge } from "../components/ExerciseBadge"
import { FocusedUnit } from "../focused-unit"
import type { RichTextJSON } from "../rich-text"
import { array, boolean, childUnit, number, object, string, unit, UnitView } from "../schema"
import type { ObjectHandle } from "../schema/object"
import type { HandleOf, SnapshotOf } from "../schema/types"
import { type PlayerControls, VideoPlayer } from "../video-player"
import { DragAndDropBlanks, FillInTheBlank } from "./blanks"
import { MultipleChoice, SingleChoice } from "./choice"
import { FreeText } from "./free-text"
import { ImageDragAndDrop } from "./image-drag-and-drop"
import { emptyInlineText, FieldLabel } from "./shared"
import { TextInput } from "./text-input"

/** Exercises a video can pause for; any unit of this union renders itself via `UnitView`. */
const markChild = childUnit([
  SingleChoice,
  MultipleChoice,
  TextInput,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  FreeText,
])

const markFields = {
  /** shown on the timeline and above the exercise, falls back to a generic name */
  title: string(),
  /** in seconds from the start of the video */
  startTime: number(),
  /** the video pauses and shows the exercise without learners clicking */
  autoOpen: boolean(),
  /** learners cannot continue the video until the exercise is solved */
  mandatory: boolean(),
  child: markChild,
}

const videoFields = {
  /** YouTube link, or link to a video file the browser can play */
  src: string(),
  /** in insertion order, read them through `sortedMarks` */
  marks: array(object(markFields)),
}

export const InteractiveVideo = unit({
  type: "interactive-video",
  fields: videoFields,
  render: ({ handle }) => <InteractiveVideoEditor handle={handle} />,
})

/** marks closer than this in seconds would open right after one another */
export const MIN_MARK_GAP = 3

export type MarkHandle = ObjectHandle<typeof markFields>
export type MarkChildHandle = HandleOf<typeof markChild>

const emptyText: RichTextJSON = { type: "doc", content: [{ type: "paragraph" }] }

/** what authors can add at a point of the video, with empty content to start from */
const childTypes: { label: string; create: () => SnapshotOf<typeof markChild> }[] = [
  {
    label: "Single Choice",
    create: () =>
      SingleChoice.createUnit({
        task: emptyText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    label: "Multiple Choice",
    create: () =>
      MultipleChoice.createUnit({
        task: emptyText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    label: "Texteingabe",
    create: () => TextInput.createUnit({ task: emptyText, answers: [emptyInlineText] }),
  },
  { label: "Lückentext", create: () => FillInTheBlank.createUnit({ content: emptyText }) },
  {
    label: "Lückentext (Drag & Drop)",
    create: () => DragAndDropBlanks.createUnit({ content: emptyText, extraAnswers: [] }),
  },
  {
    label: "Drag & Drop Bild",
    create: () =>
      ImageDragAndDrop.createUnit({
        task: emptyText,
        image: "",
        zonesVisible: true,
        zones: [],
        extraAnswers: [],
      }),
  },
  { label: "Freitext", create: () => FreeText.createUnit({ task: emptyText, minLength: 0 }) },
]

function InteractiveVideoEditor({ handle }: { handle: ObjectHandle<typeof videoFields> }) {
  const src = handle.field("src")
  const marks = handle.field("marks")
  const player = useRef<PlayerControls>(null)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [childType, setChildType] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const sorted = sortedMarks(marks.children())
  const selectedIndex = sorted.findIndex((mark) => markId(mark) === selectedId)
  const selected = sorted[selectedIndex]
  const { focus } = useContext(FocusedUnit)
  const nearby = markNear(sorted, time)

  useEffect(() => focus(selectedId), [focus, selectedId])

  function select(mark: MarkHandle) {
    setSelectedId(markId(mark))
    player.current?.seek(mark.field("startTime").get())
  }

  function add() {
    const child = childTypes[childType]?.create()
    if (!child || nearby) return
    player.current?.pause()
    const startTime = roundTime(time)
    marks.insert(marks.length, { title: "", startTime, autoOpen: true, mandatory: false, child })
    setSelectedId(child.id)
  }

  return (
    <div className="exercise">
      <ExerciseBadge
        label="Interaktives Video"
        help="Das Video hält an markierten Stellen an und zeigt eine Aufgabe."
      />

      <FieldLabel hint="Link zu YouTube oder zu einer Videodatei (z. B. mp4 oder webm).">
        Video
      </FieldLabel>
      <input
        type="url"
        className="text-input"
        aria-label="Link zum Video"
        placeholder="https://…"
        value={src.get()}
        onChange={(event) => src.set(event.currentTarget.value)}
      />
      {src.get() ? (
        <>
          <VideoPlayer
            src={src.get()}
            controls={player}
            onTime={setTime}
            onDuration={setDuration}
          />
          <MarkTimeline
            marks={sorted}
            duration={duration}
            isActive={(mark) => markId(mark) === selectedId}
            onClick={select}
          />
        </>
      ) : null}

      <FieldLabel hint="Spiele das Video bis zur gewünschten Stelle und füge dort eine Aufgabe ein.">
        Aufgaben im Video
      </FieldLabel>
      <div className="input-row">
        <select
          className="text-input"
          aria-label="Art der Aufgabe"
          value={childType}
          onChange={(event) => setChildType(Number(event.currentTarget.value))}
        >
          {childTypes.map(({ label }, index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" className="add-answer" disabled={nearby !== undefined} onClick={add}>
          <Plus aria-hidden="true" />
          Bei {formatTime(time)} einfügen
        </button>
      </div>
      {nearby ? <TooCloseHint mark={nearby} /> : null}
      {sorted.length > 0 ? (
        <ul className="video-marks">
          {sorted.map((mark, index) => (
            <li key={markId(mark)}>
              <button
                type="button"
                className="video-marks__item"
                aria-pressed={markId(mark) === selectedId}
                onClick={() => select(mark)}
              >
                <span className="zone-panel__number">{index + 1}</span>
                <span className="video-marks__title">{markTitle(mark)}</span>
                <span className="video-marks__time">
                  {formatTime(mark.field("startTime").get())}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {selected ? (
        <MarkPanel
          key={markId(selected)}
          mark={selected}
          number={selectedIndex + 1}
          time={time}
          nearby={markNear(sorted, time, selected)}
          onRemove={() => {
            marks.remove(marks.children().indexOf(selected))
            setSelectedId(null)
          }}
        />
      ) : (
        <p className="exercise__hint">Wähle eine Aufgabe aus, um sie zu bearbeiten.</p>
      )}
    </div>
  )
}

function MarkPanel({
  mark,
  number,
  time,
  nearby,
  onRemove,
}: {
  mark: MarkHandle
  number: number
  time: number
  /** another mark too close to `time` to move this one there */
  nearby: MarkHandle | undefined
  onRemove: () => void
}) {
  const title = mark.field("title")
  const startTime = mark.field("startTime")
  const autoOpen = mark.field("autoOpen")
  const mandatory = mark.field("mandatory")

  return (
    <div className="zone-panel">
      <div className="zone-panel__header">
        <span className="zone-panel__number">{number}</span>
        <input
          className="text-input"
          aria-label="Titel der Aufgabe"
          placeholder="Titel (optional)"
          value={title.get()}
          onChange={(event) => title.set(event.currentTarget.value)}
        />
        <button
          type="button"
          className="answer-input__remove"
          aria-label="Aufgabe löschen"
          title="Aufgabe löschen"
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </button>
      </div>
      <div className="video-mark__settings">
        <span>Bei {formatTime(startTime.get())}</span>
        <button
          type="button"
          className="add-answer"
          disabled={nearby !== undefined}
          onClick={() => startTime.set(roundTime(time))}
        >
          Auf {formatTime(time)} verschieben
        </button>
      </div>
      {nearby ? <TooCloseHint mark={nearby} /> : null}
      <label className="toggle">
        <input
          type="checkbox"
          checked={autoOpen.get()}
          onChange={(event) => {
            autoOpen.set(event.currentTarget.checked)
            if (!event.currentTarget.checked) mandatory.set(false)
          }}
        />
        Video hält automatisch an
      </label>
      <label className="toggle">
        <input
          type="checkbox"
          checked={mandatory.get()}
          onChange={(event) => {
            mandatory.set(event.currentTarget.checked)
            if (event.currentTarget.checked) autoOpen.set(true)
          }}
        />
        Muss gelöst werden, um weiterzuschauen
      </label>
      <div className="video-mark__child">
        <UnitView handle={mark.field("child")} />
      </div>
    </div>
  )
}

function TooCloseHint({ mark }: { mark: MarkHandle }) {
  return (
    <p className="exercise__hint">
      Zu nah an „{markTitle(mark)}" bei {formatTime(mark.field("startTime").get())}. Aufgaben
      brauchen mindestens {MIN_MARK_GAP} Sekunden Abstand.
    </p>
  )
}

/** Dots on a bar under the video, one per mark; shared by editor and learner preview. */
export function MarkTimeline({
  marks,
  duration,
  isActive = () => false,
  isSolved = () => false,
  onClick,
}: {
  marks: MarkHandle[]
  duration: number
  isActive?: (mark: MarkHandle) => boolean
  isSolved?: (mark: MarkHandle) => boolean
  onClick: (mark: MarkHandle) => void
}) {
  if (!duration) return null
  return (
    <div className="video-timeline">
      {marks.map((mark) => (
        <button
          key={markId(mark)}
          type="button"
          className="video-timeline__dot"
          data-active={isActive(mark) || undefined}
          data-mandatory={mark.field("mandatory").get() || undefined}
          data-solved={isSolved(mark) || undefined}
          style={{ left: `${(mark.field("startTime").get() / duration) * 100}%` }}
          aria-label={`${markTitle(mark)} bei ${formatTime(mark.field("startTime").get())}`}
          title={markTitle(mark)}
          onClick={() => onClick(mark)}
        />
      ))}
    </div>
  )
}

export function sortedMarks(marks: MarkHandle[]) {
  return [...marks].sort((a, b) => a.field("startTime").get() - b.field("startTime").get())
}

/** a mark other than `except` that is too close to `time` for another mark there */
export function markNear(marks: MarkHandle[], time: number, except?: MarkHandle) {
  return marks.find(
    (mark) =>
      markId(mark) !== (except && markId(except)) &&
      Math.abs(mark.field("startTime").get() - roundTime(time)) < MIN_MARK_GAP,
  )
}

function roundTime(seconds: number) {
  return Math.round(seconds * 10) / 10
}

/** the nested exercise's unit ID identifies the mark */
export function markId(mark: MarkHandle) {
  return mark.field("child").id
}

export function markTitle(mark: MarkHandle) {
  return mark.field("title").get() || "Aufgabe"
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`
}
