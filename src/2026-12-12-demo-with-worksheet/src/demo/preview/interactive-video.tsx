import { Play, RotateCcw } from "lucide-react"
import { type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react"

import { ExerciseBadge } from "../../editor/components/ExerciseBadge"
import {
  formatTime,
  type InteractiveVideo,
  type MarkChildHandle,
  type MarkHandle,
  MarkTimeline,
  markId,
  markTitle,
  sortedMarks,
} from "../../editor/content"
import { FocusedUnit } from "../../editor/focused-unit"
import type { HandleOf } from "../../editor/schema/types"
import { type PlayerControls, VideoPlayer } from "../../editor/video-player"
import { type CheckStatus, CheckStatusListener } from "./shared"

// Worksheet checking happens at the bottom, so video tasks stay visible and
// mandatory marks cannot require a check during playback.
export function WorksheetVideoPreview({
  handle,
  renderChild,
}: {
  handle: HandleOf<typeof InteractiveVideo>
  renderChild: (child: MarkChildHandle) => ReactNode
}) {
  const marks = sortedMarks(handle.field("marks").children())
  const src = handle.field("src").get()
  const controls = useRef<PlayerControls>(null)
  const [duration, setDuration] = useState(0)
  return (
    <section className="exercise worksheet__video">
      <ExerciseBadge label="Interaktives Video" help="Aufgaben im Video" />
      {src ? (
        <VideoPlayer src={src} controls={controls} onTime={() => {}} onDuration={setDuration} />
      ) : (
        <p className="exercise__hint">Noch kein Video ausgewählt.</p>
      )}
      <MarkTimeline
        marks={marks}
        duration={duration}
        onClick={(mark) => {
          controls.current?.seek(mark.field("startTime").get())
          document
            .getElementById(`worksheet-mark-${markId(mark)}`)
            ?.scrollIntoView({ block: "nearest" })
        }}
      />
      {marks.map((mark) => (
        <div
          id={`worksheet-mark-${markId(mark)}`}
          key={markId(mark)}
          className="worksheet__video-mark"
        >
          <h3>
            {markTitle(mark)} · {formatTime(mark.field("startTime").get())}
          </h3>
          {renderChild(mark.field("child"))}
        </div>
      ))}
    </section>
  )
}

/** marks without auto open offer a button for this many seconds after their start */
const HINT_SECONDS = 3
/** a bigger step between two time reports is a seek, not playback */
const MAX_PLAYBACK_STEP = 1

export function InteractiveVideoPreview({
  handle,
  renderChild,
}: {
  handle: HandleOf<typeof InteractiveVideo>
  /** passed in, so nested exercises render like top-level ones without an import cycle */
  renderChild: (child: MarkChildHandle) => ReactNode
}) {
  const player = useRef<PlayerControls>(null)
  /** last reported position, to notice marks crossed while playing */
  const lastTime = useRef(0)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [solved, setSolved] = useState<ReadonlySet<string>>(new Set())
  const focused = useContext(FocusedUnit).id
  const marks = sortedMarks(handle.field("marks").children())
  const src = handle.field("src").get()
  const openMark = marks.find((mark) => markId(mark) === openId)
  const isSolved = (mark: MarkHandle) => solved.has(markId(mark))
  const startOf = (mark: MarkHandle) => mark.field("startTime").get()

  // the mark the author selects opens here too, so they see what learners get
  const focusedStart = marks
    .find((mark) => markId(mark) === focused)
    ?.field("startTime")
    .get()
  useEffect(() => {
    if (focused === null || focusedStart === undefined) return
    lastTime.current = focusedStart
    player.current?.seek(focusedStart)
    player.current?.pause()
    setOpenId(focused)
  }, [focused, focusedStart])

  const reportStatus = useCallback(
    (status: CheckStatus) => {
      if (!openId || (status !== "correct" && status !== "submitted")) return
      setSolved((current) => (current.has(openId) ? current : new Set(current).add(openId)))
    },
    [openId],
  )

  /** first unsolved mandatory mark before `time`, learners may not get past it */
  const blockerBefore = (time: number) =>
    marks.find((mark) => mark.field("mandatory").get() && !isSolved(mark) && startOf(mark) < time)

  function open(mark: MarkHandle) {
    const target = blockerBefore(startOf(mark)) ?? mark
    seek(startOf(target))
    player.current?.pause()
    setOpenId(markId(target))
  }

  function seek(to: number) {
    lastTime.current = to
    player.current?.seek(to)
  }

  function onTime(now: number) {
    const previous = lastTime.current
    lastTime.current = now
    setTime(now)
    if (openId) return
    const step = now - previous
    if (step < 0 || step > MAX_PLAYBACK_STEP) {
      const blocker = blockerBefore(now)
      if (blocker) open(blocker)
      return
    }
    const reached = marks.find(
      (mark) =>
        mark.field("autoOpen").get() &&
        !isSolved(mark) &&
        previous < startOf(mark) &&
        startOf(mark) <= now,
    )
    if (reached) open(reached)
  }

  /** leaves the exercise; an unsolved mandatory one sends learners back to watch again */
  function close(mark: MarkHandle) {
    setOpenId(null)
    if (mark.field("mandatory").get() && !isSolved(mark)) {
      const before = marks.filter((other) => startOf(other) < startOf(mark)).at(-1)
      seek(before ? startOf(before) + 0.1 : 0)
    }
    player.current?.play()
  }

  const hint = marks.find(
    (mark) =>
      !mark.field("autoOpen").get() && startOf(mark) <= time && time < startOf(mark) + HINT_SECONDS,
  )
  const solvedCount = marks.filter(isSolved).length

  return (
    <section className="exercise">
      <ExerciseBadge label="Interaktives Video" help="Das Video hält an und zeigt dir Aufgaben." />
      {src ? (
        <div className="video-stage">
          <VideoPlayer src={src} controls={player} onTime={onTime} onDuration={setDuration} />
          {hint ? (
            <button type="button" className="chip video-stage__hint" onClick={() => open(hint)}>
              {markTitle(hint)}
            </button>
          ) : null}
        </div>
      ) : (
        <p className="exercise__hint">Noch kein Video ausgewählt.</p>
      )}
      <MarkTimeline marks={marks} duration={duration} isSolved={isSolved} onClick={open} />
      {marks.length > 0 ? (
        <p className="preview-counter">
          {solvedCount} von {marks.length} Aufgaben gelöst · {formatTime(time)}
        </p>
      ) : null}
      {openMark ? (
        <MarkDialog
          title={markTitle(openMark)}
          mustRewatch={openMark.field("mandatory").get() && !isSolved(openMark)}
          onClose={() => close(openMark)}
        >
          <CheckStatusListener value={reportStatus}>
            {renderChild(openMark.field("child"))}
          </CheckStatusListener>
        </MarkDialog>
      ) : null}
    </section>
  )
}

/** Covers the screen of the preview device, the paused video stays visible behind it. */
function MarkDialog({
  title,
  mustRewatch,
  onClose,
  children,
}: {
  title: string
  /** closing sends learners back in the video instead of letting them continue */
  mustRewatch: boolean
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => dialog.current?.focus(), [])

  return (
    <div className="mark-dialog__backdrop" onClick={onClose}>
      <div
        ref={dialog}
        className="mark-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.key === "Escape" && onClose()}
      >
        <header className="mark-dialog__header">
          <h3 className="mark-dialog__title">{title}</h3>
          <button type="button" className="chip mark-dialog__continue" onClick={onClose}>
            {mustRewatch ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}
            {mustRewatch ? "Nochmal ansehen" : "Weiter"}
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}
