import { EditorMode, useEditor, type Editor } from "@editor/editor"
import {
  array,
  block,
  BlockView,
  boolean,
  count,
  discriminatedUnion,
  object,
  string,
  type SnapshotOf,
  type StoredBlock,
  type StoredValueOf,
} from "@editor/schema"
import { Plus, Trash2 } from "lucide-react"
import {
  createElement,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { checkPractice, isExhausted } from "../arrangement/interaction.ts"
import { PracticeRetries } from "../arrangement/practice-context.ts"
import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"
import { VideoPlayer, type PlayerControls } from "./VideoPlayer.tsx"

import styles from "./InteractiveVideo.module.css"

const exerciseDefinitions = [
  MultipleChoice,
  SingleChoice,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  TextInput,
  FreeText,
] as const

export const videoExercise = discriminatedUnion(exerciseDefinitions)
const markSchema = object({
  title: string(),
  time: count(),
  autoOpen: boolean(),
  required: boolean(),
  child: videoExercise,
})
const marksSchema = array(markSchema, { defaultLength: 0 })
type Mark = StoredValueOf<typeof markSchema>
type Child = StoredValueOf<typeof videoExercise>
type MarkSnapshot = SnapshotOf<typeof markSchema>

export function formatTime(seconds: number): string {
  const time = Math.floor(seconds)
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`
}

export function orderedMarks(marks: readonly MarkSnapshot[]): MarkSnapshot[] {
  return [...marks].sort((a, b) => a.time - b.time || a.child.id.localeCompare(b.child.id))
}

/** A successful check, not an entered response, completes automatically graded exercises. */
export function completedMarker(child: Child, editor: Editor): boolean {
  if (child.type === "free-text") return FreeText.inspect(child, editor).hasAnswer
  if ((editor.attempts.get(child.id)?.get() ?? 0) === 0) return false
  const exercise = exerciseDefinitions.find((definition) => definition.type === child.type)
  if (!exercise) return false
  const response = exercise.inspect(child, editor)
  return response.hasAnswer && response.evaluate?.().correct === true
}

export const InteractiveVideo = block({
  type: "interactive-video",
  fields: { src: string(), marks: marksSchema },
  render: function InteractiveVideoView({ value }): ReactNode {
    const editor = useEditor()
    return editor.mode === EditorMode.EditingContent ? (
      <Authoring value={value} />
    ) : (
      <Learner value={value} />
    )
  },
})

type Video = StoredValueOf<typeof InteractiveVideo>
const choices = [
  ["Multiple Choice", MultipleChoice],
  ["Single Choice", SingleChoice],
  ["Lückentext", FillInTheBlank],
  ["Lückentext (Drag & Drop)", DragAndDropBlanks],
  ["Drag & Drop Bild", ImageDragAndDrop],
  ["Texteingabe", TextInput],
  ["Freitext", FreeText],
] as const

function Authoring({ value }: { value: Video }) {
  const srcId = useId()
  const titleId = useId()
  const timeId = useId()
  const player = useRef<PlayerControls | null>(null)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [kind, setKind] = useState(0)
  const [selectedId, setSelectedId] = useState<string>()
  const marks = value.marks.children()
  const sorted = [...marks].sort(
    (a, b) => a.time.get() - b.time.get() || a.child.id.localeCompare(b.child.id),
  )
  const selected = marks.find((mark) => mark.child.id === selectedId)
  const timestamp = Math.floor(time)

  function select(mark: Mark) {
    setSelectedId(mark.child.id)
    player.current?.seek(mark.time.get())
    player.current?.pause()
  }
  function add() {
    const definition = choices[kind]?.[1] ?? MultipleChoice
    const child = definition.defaultValue()
    value.marks.insert(value.marks.length, {
      title: "",
      time: timestamp,
      autoOpen: true,
      required: false,
      child,
    })
    setSelectedId(child.id)
    player.current?.pause()
  }

  return (
    <section className={styles.author} aria-label="Interaktives Video">
      <p className={styles.type}>Interaktives Video</p>
      <label className={styles.fieldLabel} htmlFor={srcId}>
        Video
      </label>
      <p className={styles.hint}>
        YouTube-Link oder Link zu einer Videodatei (z. B. mp4 oder webm).
      </p>
      <input
        id={srcId}
        type="url"
        value={value.src.get()}
        placeholder="https://…"
        onChange={(event) => value.src.set(event.currentTarget.value)}
      />
      {value.src.get() && (
        <div className={styles.player}>
          <VideoPlayer
            src={value.src.get()}
            controls={player}
            onTime={setTime}
            onDuration={setDuration}
            onPlay={() => {}}
          />
        </div>
      )}
      <Timeline marks={sorted} duration={duration} activeId={selectedId} onSelect={select} />
      <div className={styles.add}>
        <label className={styles.fieldLabel} htmlFor={timeId}>
          Aufgabe bei Sekunde
        </label>
        <input
          id={timeId}
          type="number"
          min="0"
          step="1"
          value={timestamp}
          onChange={(event) => {
            const next = Number(event.currentTarget.value)
            if (Number.isSafeInteger(next) && next >= 0) {
              setTime(next)
              player.current?.seek(next)
            }
          }}
        />
        <select
          aria-label="Art der Aufgabe"
          value={kind}
          onChange={(event) => setKind(Number(event.currentTarget.value))}
        >
          {choices.map(([label], index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
        <button type="button" onClick={add}>
          <Plus size={18} aria-hidden="true" /> Aufgabe hinzufügen
        </button>
      </div>
      {sorted.length > 0 && (
        <ul className={styles.markList} aria-label="Aufgaben im Video">
          {sorted.map((mark) => (
            <li key={mark.child.id}>
              <button
                type="button"
                aria-pressed={mark.child.id === selectedId}
                onClick={() => select(mark)}
              >
                {mark.title.get() || "Aufgabe"} · {formatTime(mark.time.get())}
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <div className={styles.panel} data-child-id={selected.child.id}>
          <div className={styles.row}>
            <label className={styles.fieldLabel} htmlFor={titleId}>
              Titel der Aufgabe
            </label>
            <input
              id={titleId}
              value={selected.title.get()}
              onChange={(event) => selected.title.set(event.currentTarget.value)}
            />
            <button
              type="button"
              aria-label="Aufgabe löschen"
              onClick={() => {
                value.marks.remove(marks.findIndex((mark) => mark.child.id === selected.child.id))
                setSelectedId(undefined)
              }}
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
          <label className={styles.fieldLabel}>
            Zeitpunkt (Sekunden)
            <input
              type="number"
              min="0"
              step="1"
              value={selected.time.get()}
              onChange={(event) => {
                const next = Number(event.currentTarget.value)
                if (Number.isSafeInteger(next) && next >= 0) selected.time.set(next)
              }}
            />
          </label>
          <button type="button" onClick={() => selected.time.set(timestamp)}>
            Auf aktuelle Position verschieben
          </button>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={selected.autoOpen.get()}
              onChange={(event) => selected.autoOpen.set(event.currentTarget.checked)}
            />
            Automatisch öffnen
          </label>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={selected.required.get()}
              onChange={(event) => selected.required.set(event.currentTarget.checked)}
            />
            Erforderlich, um weiterzuschauen
          </label>
          <div className={styles.nested}>
            <BlockView value={selected.child} />
          </div>
        </div>
      )}
    </section>
  )
}

function Timeline({
  marks,
  duration,
  activeId,
  completed,
  onSelect,
}: {
  marks: readonly Mark[]
  duration: number
  activeId: string | undefined
  completed?: ReadonlySet<string>
  onSelect(mark: Mark): void
}) {
  return (
    <div className={styles.timeline} role="group" aria-label="Aufgaben auf der Zeitleiste">
      {marks.map((mark) => (
        <button
          key={mark.child.id}
          type="button"
          style={{
            left: `${duration > 0 ? Math.min(100, (mark.time.get() / duration) * 100) : 0}%`,
          }}
          aria-label={`${mark.title.get() || "Aufgabe"} bei ${formatTime(mark.time.get())}${completed?.has(mark.child.id) ? ", abgeschlossen" : ""}`}
          aria-pressed={activeId === mark.child.id}
          onClick={() => onSelect(mark)}
          title={`${mark.title.get() || "Aufgabe"} · ${formatTime(mark.time.get())}`}
        />
      ))}
    </div>
  )
}

/** Only past required markers block seeking. A marker at the exact position is reachable. */
export function blockingMarker(
  marks: readonly MarkSnapshot[],
  completed: ReadonlySet<string>,
  target: number,
): MarkSnapshot | undefined {
  let earliest: MarkSnapshot | undefined
  for (const mark of marks) {
    if (!mark.required || completed.has(mark.child.id) || mark.time >= target) continue
    if (
      !earliest ||
      mark.time < earliest.time ||
      (mark.time === earliest.time && mark.child.id < earliest.child.id)
    ) {
      earliest = mark
    }
  }
  return earliest
}

function Learner({ value }: { value: Video }) {
  const editor = useEditor()
  const retries = useContext(PracticeRetries)
  const player = useRef<PlayerControls | null>(null)
  const lastTime = useRef(0)
  const opened = useRef<string | null>(null)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [reviewed, setReviewed] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        value.marks
          .children()
          .filter((mark) => (editor.attempts.get(mark.child.id)?.get() ?? 0) > 0)
          .map((mark) => mark.child.id),
      ),
  )
  const revision = editor.getRevision()
  const marks = useMemo(
    () =>
      [...value.marks.children()].sort(
        (a, b) => a.time.get() - b.time.get() || a.child.id.localeCompare(b.child.id),
      ),
    [value, revision],
  )
  const snapshots = useMemo(() => marks.map((mark) => mark.snapshot()), [marks])
  const completed = useMemo(
    () =>
      new Set(
        marks.filter((mark) => completedMarker(mark.child, editor)).map((mark) => mark.child.id),
      ),
    [marks, editor, revision],
  )
  const openMark = marks.find((mark) => mark.child.id === openId)
  const blocker = (target: number) =>
    editor.mode === EditorMode.Answering ? blockingMarker(snapshots, completed, target) : undefined

  function open(mark: Mark) {
    const first = blocker(mark.time.get())
    const target = first ? (marks.find((entry) => entry.child.id === first.child.id) ?? mark) : mark
    lastTime.current = target.time.get()
    opened.current = target.child.id
    setTime(lastTime.current)
    player.current?.seek(lastTime.current)
    player.current?.pause()
    setOpenId(target.child.id)
  }
  function onTime(now: number) {
    if (opened.current) {
      player.current?.pause()
      return
    }
    const previous = lastTime.current
    lastTime.current = now
    const forbidden = blocker(now)
    if (forbidden) {
      const target = marks.find((mark) => mark.child.id === forbidden.child.id)
      if (target) open(target)
      return
    }
    setTime(now)
    if (now < previous || now - previous > 1.5) return
    const reached = marks.find(
      (mark) =>
        mark.autoOpen.get() &&
        !completed.has(mark.child.id) &&
        previous < mark.time.get() &&
        mark.time.get() <= now,
    )
    if (reached) open(reached)
  }
  function close() {
    if (!openMark) return
    opened.current = null
    setOpenId(null)
    if (
      editor.mode === EditorMode.Answering &&
      openMark.required.get() &&
      !completed.has(openMark.child.id)
    ) {
      const start = Math.max(0, openMark.time.get() - 1)
      lastTime.current = start
      player.current?.seek(start)
      setTime(start)
    } else player.current?.play()
  }
  function check() {
    if (!openMark || retries === undefined || openMark.child.type === "free-text") return
    const child = openMark.child
    if (checkPractice({ items: [child], editor, retries })) {
      setReviewed((old) => new Set(old).add(child.id))
    }
  }
  const count = marks.filter((mark) => completed.has(mark.child.id)).length
  const checked = Boolean(openMark && reviewed.has(openMark.child.id))
  const canRetry = Boolean(
    openMark &&
    retries !== undefined &&
    !completed.has(openMark.child.id) &&
    !isExhausted(editor.attempts.get(openMark.child.id)?.get() ?? 0, retries),
  )
  const canCheck = Boolean(
    openMark &&
    openMark.child.type !== "free-text" &&
    retries !== undefined &&
    !checked &&
    exerciseDefinitions
      .find((definition) => definition.type === openMark.child.type)
      ?.inspect(openMark.child, editor).hasAnswer,
  )

  return (
    <section className={styles.learner} aria-label="Interaktives Video">
      <p className={styles.pill}>Interaktives Video</p>
      {value.src.get() ? (
        <div className={styles.player}>
          <VideoPlayer
            src={value.src.get()}
            controls={player}
            onDuration={setDuration}
            onTime={onTime}
            onPlay={() => {
              if (opened.current) {
                player.current?.pause()
                return
              }
              const start = marks.find(
                (mark) =>
                  mark.time.get() === 0 && mark.autoOpen.get() && !completed.has(mark.child.id),
              )
              if (start) open(start)
            }}
          />
        </div>
      ) : (
        <p>Noch kein Video ausgewählt.</p>
      )}
      <Timeline
        marks={marks}
        duration={duration}
        activeId={openId ?? undefined}
        completed={completed}
        onSelect={open}
      />
      {marks.length > 0 && (
        <p className={styles.progress} role="status">
          {count} von {marks.length} Aufgaben abgeschlossen · {formatTime(time)}
        </p>
      )}
      {openMark && (
        <Sheet
          title={openMark.title.get() || "Aufgabe"}
          onClose={close}
          action={
            editor.mode === EditorMode.Answering &&
            openMark.required.get() &&
            !completed.has(openMark.child.id)
              ? "Nochmal ansehen"
              : "Weiter"
          }
        >
          <div data-child-id={openMark.child.id}>
            {createElement((openMark.child as StoredBlock<string, {}>).definition.render, {
              value: openMark.child,
              review: checked || editor.mode !== EditorMode.Answering,
            })}
            {editor.mode === EditorMode.Answering &&
              openMark.child.type !== "free-text" &&
              retries !== undefined && (
                <div className={styles.check}>
                  {checked ? (
                    !completed.has(openMark.child.id) &&
                    canRetry && (
                      <button
                        type="button"
                        onClick={() => {
                          editor.answers.remove(openMark.child.id)
                          setReviewed((old) => {
                            const next = new Set(old)
                            next.delete(openMark.child.id)
                            return next
                          })
                        }}
                      >
                        Nochmal probieren
                      </button>
                    )
                  ) : (
                    <button type="button" disabled={!canCheck} onClick={check}>
                      Überprüfen
                    </button>
                  )}
                </div>
              )}
          </div>
        </Sheet>
      )}
    </section>
  )
}

function Sheet({
  title,
  action,
  onClose,
  children,
}: {
  title: string
  action: string
  onClose(): void
  children: ReactNode
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  useEffect(() => {
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    sheet.current?.focus()
    return () => previous.current?.focus()
  }, [])
  return (
    <div className={styles.backdrop}>
      <div
        ref={sheet}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation()
            onClose()
          }
          if (event.key !== "Tab") return
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [contenteditable="true"]',
            ),
          )
          const first = controls[0],
            last = controls.at(-1)
          if (
            event.shiftKey &&
            (document.activeElement === first || document.activeElement === sheet.current)
          ) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
      >
        <header className={styles.sheetHeader}>
          <h3>{title}</h3>
          <button type="button" onClick={onClose}>
            {action}
          </button>
        </header>
        <div className={styles.sheetBody}>{children}</div>
      </div>
    </div>
  )
}
