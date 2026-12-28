import { EditorMode, useEditor, type Editor } from "@editor/editor"
import {
  array,
  block,
  BlockView,
  boolean,
  count,
  object,
  string,
  type SnapshotOf,
  type StoredBlock,
  type StoredValueOf,
} from "@editor/schema"
import { ChevronDown, Play, Plus, RotateCcw, Trash2 } from "lucide-react"
import {
  createElement,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { exerciseBlockSchema } from "../arrangement/exercises.ts"
import { checkPractice, isExhausted } from "../arrangement/interaction.ts"
import { PracticeRetries } from "../arrangement/practice-context.ts"
import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { ExerciseBadge } from "../shared-components/exercise-badge/ExerciseBadge.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"
import { SelectedMark } from "./selected-mark-context.ts"
import { VideoPlayer, type PlayerControls } from "./VideoPlayer.tsx"

import styles from "./InteractiveVideo.module.css"

const markSchema = object({
  title: string(),
  time: count(),
  autoOpen: boolean(),
  required: boolean(),
  child: exerciseBlockSchema,
})
const marksSchema = array(markSchema, { defaultLength: 0 })
type Mark = StoredValueOf<typeof markSchema>
type Child = StoredValueOf<typeof exerciseBlockSchema>
type MarkSnapshot = SnapshotOf<typeof markSchema>

function formatTime(seconds: number): string {
  const time = Math.floor(seconds)
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`
}

/** A successful check, not an entered response, completes automatically graded exercises. */
export function completedMarker(child: Child, editor: Editor): boolean {
  if (child.type === "free-text") return child.definition.inspect(child, editor).kind !== "noAnswer"
  if ((editor.attempts.get(child.id)?.get() ?? 0) === 0) return false
  const response = child.definition.inspect(child, editor)
  return response.kind === "evaluable" && response.evaluate().correct === true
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
  const { setSelected } = useContext(SelectedMark)
  const src = value.src.get()
  const marks = value.marks.children()
  const sorted = [...marks].sort(
    (a, b) => a.time.get() - b.time.get() || a.child.id.localeCompare(b.child.id),
  )
  const selectedIndex = sorted.findIndex((mark) => mark.child.id === selectedId)
  const selected = sorted[selectedIndex]
  const timestamp = Math.floor(time)

  function selectId(id: string | undefined) {
    setSelectedId(id)
    setSelected(id === undefined ? undefined : { id })
  }
  function select(mark: Mark) {
    selectId(mark.child.id)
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
    selectId(child.id)
    player.current?.pause()
  }

  return (
    <section className={styles.author} aria-label="Interaktives Video">
      <ExerciseBadge
        authoring
        label="Interaktives Video"
        help="Das Video hält an markierten Stellen an und zeigt eine Aufgabe."
      />
      <label className={styles.fieldLabel} htmlFor={srcId}>
        Video
      </label>
      <p className={styles.hint}>Link zu YouTube oder zu einer Videodatei (z. B. mp4 oder webm).</p>
      <input
        id={srcId}
        type="url"
        value={src}
        placeholder="https://…"
        onChange={(event) => value.src.set(event.currentTarget.value)}
      />
      {src && (
        <>
          <div className={styles.player}>
            <VideoPlayer
              src={src}
              controls={player}
              onTime={setTime}
              onDuration={setDuration}
              onPlay={() => {}}
            />
          </div>
          <Timeline marks={sorted} duration={duration} activeId={selectedId} onSelect={select} />
        </>
      )}
      <p className={styles.fieldLabel}>Aufgaben im Video</p>
      <p className={styles.hint}>
        Spiele das Video bis zur gewünschten Stelle und füge dort eine Aufgabe ein.
      </p>
      <div className={styles.add}>
        <label className={styles.timeLabel} htmlFor={timeId}>
          Sekunde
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
        <span className={styles.kind}>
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
          <ChevronDown size={16} aria-hidden="true" />
        </span>
        <button type="button" onClick={add}>
          <Plus size={20} aria-hidden="true" /> Bei {formatTime(time)} einfügen
        </button>
      </div>
      {sorted.length > 0 && (
        <ul className={styles.markList} aria-label="Aufgaben im Video">
          {sorted.map((mark, index) => (
            <li key={mark.child.id}>
              <button
                type="button"
                aria-pressed={mark.child.id === selectedId}
                onClick={() => select(mark)}
              >
                <span className={styles.number}>{index + 1}</span>
                <span className={styles.markTitle}>{mark.title.get() || "Aufgabe"}</span>
                <span className={styles.markTime}>{formatTime(mark.time.get())}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected ? (
        <div className={styles.panel} data-child-id={selected.child.id}>
          <div className={styles.row}>
            <span className={styles.number}>{selectedIndex + 1}</span>
            <input
              id={titleId}
              aria-label="Titel der Aufgabe"
              placeholder="Titel (optional)"
              value={selected.title.get()}
              onChange={(event) => selected.title.set(event.currentTarget.value)}
            />
            <button
              type="button"
              aria-label="Aufgabe löschen"
              onClick={() => {
                value.marks.remove(marks.findIndex((mark) => mark.child.id === selected.child.id))
                selectId(undefined)
              }}
            >
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.settings}>
            <label>
              Bei
              <input
                type="number"
                min="0"
                step="1"
                aria-label="Zeitpunkt der Aufgabe in Sekunden"
                value={selected.time.get()}
                onChange={(event) => {
                  const next = Number(event.currentTarget.value)
                  if (Number.isSafeInteger(next) && next >= 0) selected.time.set(next)
                }}
              />
            </label>
            <button type="button" onClick={() => selected.time.set(timestamp)}>
              Auf {formatTime(time)} verschieben
            </button>
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={selected.autoOpen.get()}
              onChange={(event) => {
                const checked = event.currentTarget.checked
                selected.autoOpen.set(checked)
                if (!checked) selected.required.set(false)
              }}
            />
            Video hält automatisch an
          </label>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={selected.required.get()}
              onChange={(event) => {
                const checked = event.currentTarget.checked
                selected.required.set(checked)
                if (checked) selected.autoOpen.set(true)
              }}
            />
            Muss gelöst werden, um weiterzuschauen
          </label>
          <div className={styles.nested}>
            <BlockView value={selected.child} />
          </div>
        </div>
      ) : (
        <p className={styles.hint}>Wähle eine Aufgabe aus, um sie zu bearbeiten.</p>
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
      {marks.map((mark) => {
        const time = mark.time.get()
        const title = mark.title.get() || "Aufgabe"
        const isCompleted = completed?.has(mark.child.id)
        return (
          <button
            key={mark.child.id}
            type="button"
            style={{ left: `${duration > 0 ? Math.min(100, (time / duration) * 100) : 0}%` }}
            aria-label={`${title} bei ${formatTime(time)}${isCompleted ? ", abgeschlossen" : ""}`}
            data-required={mark.required.get() || undefined}
            data-completed={isCompleted || undefined}
            aria-pressed={activeId === mark.child.id}
            onClick={() => onSelect(mark)}
            title={title}
          />
        )
      })}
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
  const [openedByAuthor, setOpenedByAuthor] = useState(false)
  const { selected } = useContext(SelectedMark)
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
    setOpenedByAuthor(false)
    show(target)
  }
  function show(mark: Mark) {
    lastTime.current = mark.time.get()
    opened.current = mark.child.id
    setTime(lastTime.current)
    player.current?.seek(lastTime.current)
    player.current?.pause()
    setOpenId(mark.child.id)
  }
  /** Authors see the exercise they selected, even behind unsolved required ones. */
  const showSelected = useEffectEvent(() => {
    if (!selected) return
    const mark = marks.find((entry) => entry.child.id === selected.id)
    if (mark) {
      setOpenedByAuthor(true)
      show(mark)
    } else {
      // The exercise belongs to another video, whose sheet covers the same screen.
      opened.current = null
      setOpenId(null)
    }
  })
  // Edits remount the preview: reopen before paint, so the sheet does not flicker.
  useLayoutEffect(() => showSelected(), [selected])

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
    }
    player.current?.play()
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
    openMark.child.definition.inspect(openMark.child, editor).kind !== "noAnswer",
  )
  const hint = marks.find(
    (mark) => !mark.autoOpen.get() && mark.time.get() <= time && time < mark.time.get() + 3,
  )
  const src = value.src.get()

  return (
    <section className={styles.learner} aria-label="Interaktives Video">
      <ExerciseBadge label="Interaktives Video" help="Das Video hält an und zeigt dir Aufgaben." />
      {src ? (
        <div className={styles.stage}>
          <div className={styles.player}>
            <VideoPlayer
              src={src}
              controls={player}
              start={time}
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
          {hint && (
            <button type="button" className={styles.stageHint} onClick={() => open(hint)}>
              {hint.title.get() || "Aufgabe"}
            </button>
          )}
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
          takeFocus={!openedByAuthor}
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
  takeFocus,
  children,
}: {
  title: string
  action: string
  onClose(): void
  /** False while the author works in the edit view, where focus has to stay. */
  takeFocus: boolean
  children: ReactNode
}) {
  const sheet = useRef<HTMLDivElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!takeFocus) return
    previous.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    sheet.current?.focus()
    return () => previous.current?.focus()
  }, [])
  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div
        ref={sheet}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation()
            onClose()
          }
          if (event.key !== "Tab") return
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [contenteditable="true"]',
          )
          const first = controls[0]
          const last = controls[controls.length - 1]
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
            {action === "Nochmal ansehen" ? (
              <RotateCcw size={16} aria-hidden="true" />
            ) : (
              <Play size={16} aria-hidden="true" />
            )}
            {action}
          </button>
        </header>
        <div>{children}</div>
      </div>
    </div>
  )
}
