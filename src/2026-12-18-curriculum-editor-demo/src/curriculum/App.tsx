import { Info, ListTree, Redo2, Undo2 } from "lucide-react"
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react"

import { schoolTypes, sourceUrl, subjects } from "./catalog.ts"
import { Actions, Dialog } from "./Controls.tsx"
import { CurriculumDocument } from "./document.ts"
import { AreaEditor, FundamentalEditor, fundamental, Outline } from "./DocumentView.tsx"
import { label } from "./Metadata.tsx"
import type { ID } from "./model.ts"
import { downloadJson, JsonView, Matrix, Preview } from "./OtherViews.tsx"
import { openRoom, type Room } from "./session.ts"

import styles from "./Workspace.module.css"
import theme from "@editor/editor/SerloEditor.module.css"

const views = [
  { id: "document", label: "Dokument" },
  { id: "matrix", label: "Matrix" },
  { id: "preview", label: "Vorschau" },
] as const

type View = (typeof views)[number]["id"] | "json"
type Location = {
  area: ID
  competency?: ID | undefined
  focus?: "title" | "competency" | undefined
}
const narrowScreen = "(max-width: 760px)"

export function App({ syncHost }: { syncHost: string | undefined }) {
  const [generation, setGeneration] = useState(0)
  const collaboration = new URLSearchParams(window.location.search).get("collab")
  return (
    <Demo
      key={generation}
      syncHost={collaboration === "local" ? undefined : syncHost}
      collaborative={collaboration !== null}
      reset={() => setGeneration((prev) => prev + 1)}
    />
  )
}

function Demo({
  syncHost,
  collaborative,
  reset,
}: {
  syncHost: string | undefined
  collaborative: boolean
  reset: () => void
}) {
  const [room, setRoom] = useState<Room | "error">()
  useEffect(() => {
    const controller = new AbortController()
    let closeRoom: (() => void) | undefined
    void openRoom(syncHost, controller.signal, collaborative).then(
      (next) => {
        if (!next) return
        const { session } = next
        if (controller.signal.aborted) return session.close()
        if (collaborative) {
          window.addEventListener("pagehide", session.leave)
          window.addEventListener("pageshow", session.rejoin)
        }
        closeRoom = () => {
          window.removeEventListener("pagehide", session.leave)
          window.removeEventListener("pageshow", session.rejoin)
          session.close()
        }
        setRoom(next)
      },
      () => {
        if (!controller.signal.aborted) setRoom("error")
      },
    )
    return () => {
      controller.abort()
      closeRoom?.()
    }
  }, [syncHost, collaborative])
  if (room && room !== "error")
    return <Workspace room={room} collaborative={collaborative} reset={reset} />
  return (
    <main className={`${theme.theme} ${styles.workspace}`} aria-busy={!room}>
      {room === "error"
        ? "Der Lehrplan konnte nicht geladen werden. Bitte lade die Seite neu."
        : "Lehrplan wird geladen …"}
    </main>
  )
}

function Workspace({
  room,
  collaborative,
  reset,
}: {
  room: Room
  collaborative: boolean
  reset: () => void
}) {
  const { editor, history, change } = room.session
  const revision = useSyncExternalStore(editor.subscribe, editor.getRevision)
  const doc = useMemo(() => new CurriculumDocument(editor), [editor, revision])
  const [view, setView] = useState<View>("document")
  const [location, setLocation] = useState<Location>({ area: "daten" })
  const [expanded, setExpanded] = useState<ReadonlySet<ID>>(() => new Set())
  const [outlineOverride, setOutlineOverride] = useState<boolean>()
  const [info, setInfo] = useState(false)
  const [preview, setPreview] = useState({ all: false, assignments: false })
  const matrix = useRef({ all: false, category: "process", top: 0, left: 0 })
  const outlineToggle = useRef<HTMLButtonElement>(null)
  const scrollPositions = useRef(new Map<string, number>())
  const [scrollTarget, setScrollTarget] = useState<{ top: number; competency?: ID | undefined }>({
    top: 0,
  })
  const narrow = useSyncExternalStore(watchScreen, () => matchMedia(narrowScreen).matches)
  const outlineOpen = outlineOverride ?? !narrow
  const node = doc.areas.get(location.area)
  const selected = node?.id ?? fundamental
  const active = (node?.competencies ?? doc.fundamentalCompetencies).find(
    ({ id }) => id === location.competency,
  )?.id
  const title = `${label(subjects, editor.content.subjectId.get())} ${editor.content.grade.get()} · ${label(schoolTypes, editor.content.schoolTypeId.get())}`

  useLayoutEffect(() => {
    window.scrollTo(0, scrollTarget.top)
    if (!scrollTarget.competency) return
    const item = document.getElementById(`competency-${scrollTarget.competency}`)
    if (
      item &&
      (item.getBoundingClientRect().top < 108 ||
        item.getBoundingClientRect().bottom > window.innerHeight)
    ) {
      item.scrollIntoView({ block: "center" })
    }
  }, [scrollTarget])

  function select(id: ID, focus?: "title") {
    setLocation({ area: id, focus })
    setPreview((previous) => ({ ...previous, all: false }))
    setScrollTarget({ top: 0 })
    matrix.current.top = 0
    revealAncestors(new CurriculumDocument(editor), id)
  }
  function revealAncestors(current: CurriculumDocument, id: ID) {
    setExpanded((previous) => {
      const next = new Set(previous)
      for (
        let parent = current.parentOf(id);
        parent !== fundamental;
        parent = current.parentOf(parent)
      )
        next.add(parent)
      return next
    })
  }
  function switchView(next: View, target?: { area: ID; competency: ID }) {
    if (next === view) return
    scrollPositions.current.set(`${view}:${selected}`, window.scrollY)
    const area = target?.area ?? selected
    const competency = target?.competency ?? active
    if (next === "document" || next === "preview") revealAncestors(doc, area)
    setLocation({ area, competency, focus: target ? "competency" : undefined })
    setView(next)
    if (next === "preview") setPreview((previous) => ({ ...previous, all: false }))
    if (next === "matrix" && matrix.current.all) {
      matrix.current.all = false
      matrix.current.top = 0
    }
    setScrollTarget({
      top: scrollPositions.current.get(`${next}:${area}`) ?? 0,
      competency: next === "preview" || next === "document" ? competency : undefined,
    })
  }
  function activate(area: ID, competency: ID) {
    setLocation((previous) =>
      previous.area === area && previous.competency === competency
        ? previous
        : { area, competency },
    )
  }
  function addArea(parentId = fundamental) {
    select(
      change(() => doc.addArea(parentId)),
      "title",
    )
    if (narrow) setOutlineOverride(false)
  }
  function shortcuts(event: KeyboardEvent) {
    if (
      event.key === "Escape" &&
      narrow &&
      withOutline &&
      outlineOpen &&
      !document.querySelector("dialog[open], :popover-open")
    ) {
      setOutlineOverride(false)
      outlineToggle.current?.focus()
    }
    if ((!event.metaKey && !event.ctrlKey) || event.altKey) return
    const key = event.key.toLowerCase()
    if (key !== "z" && key !== "y") return
    if (event.target instanceof HTMLInputElement && event.target.type === "search") return
    event.preventDefault()
    if ((key === "z" && event.shiftKey) || key === "y") history.redo()
    else history.undo()
  }

  const editorProps = {
    doc,
    change,
    active,
    focusCompetency: location.focus === "competency" ? active : undefined,
    activate: (id: ID) => activate(selected, id),
  }
  const withOutline = view === "document" || view === "preview"
  return (
    <main className={`${theme.theme} ${styles.workspace}`} onKeyDownCapture={shortcuts}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <button
            ref={outlineToggle}
            type="button"
            className={styles.iconButton}
            aria-label="Gliederung"
            title="Gliederung"
            aria-controls={outlineOpen && withOutline ? "outline" : undefined}
            aria-expanded={withOutline && outlineOpen}
            disabled={!withOutline}
            onClick={() => setOutlineOverride(!outlineOpen)}
          >
            <ListTree size={19} aria-hidden="true" />
          </button>
          <h1>{title}</h1>
          <button
            type="button"
            className={styles.info}
            aria-haspopup="dialog"
            aria-label="Beispieldaten und Quellen"
            title="Beispieldaten und Quellen"
            onClick={() => setInfo(true)}
          >
            <span>Beispieldaten</span>
            <Info size={16} aria-hidden="true" />
          </button>
        </div>
        <nav className={styles.views} aria-label="Ansicht">
          {views.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => switchView(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Rückgängig"
            title="Rückgängig (Strg/⌘ + Z)"
            disabled={!history.canUndo()}
            onClick={() => history.undo()}
          >
            <Undo2 size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Wiederholen"
            title="Wiederholen (Strg/⌘ + Umschalt + Z)"
            disabled={!history.canRedo()}
            onClick={() => history.redo()}
          >
            <Redo2 size={18} aria-hidden="true" />
          </button>
          <Actions label="Weitere Aktionen">
            <button type="button" onClick={() => switchView("json")}>
              JSON anzeigen
            </button>
            <button type="button" onClick={() => downloadJson(doc.snapshot())}>
              JSON herunterladen
            </button>
            <button type="button" onClick={() => setInfo(true)}>
              Beispieldaten und Quellen
            </button>
            {!collaborative && (
              <button type="button" onClick={reset}>
                Demo zurücksetzen
              </button>
            )}
          </Actions>
        </div>
      </header>
      {info && (
        <Dialog title="Beispieldaten und Quellen" close={() => setInfo(false)}>
          <p>
            <a href={sourceUrl}>LehrplanPLUS</a> dient als Vorlage für Gliederung und
            Zeitrichtwerte. Kompetenztexte, Zuordnungen, Verweise und Materialien sind
            Beispieldaten, keine amtlichen Inhalte.
          </p>
          <p className={styles.dialogForm}>
            {collaborative
              ? "In dieser Ansicht können Änderungen mit anderen geteilt werden."
              : "Änderungen bleiben in diesem Tab und werden nicht gespeichert. Beim Neuladen oder Zurücksetzen erscheint wieder der ursprüngliche Lehrplan."}
          </p>
          {collaborative && <CollaborationStatus room={room} />}
        </Dialog>
      )}
      <div className={withOutline && outlineOpen ? styles.layout : undefined}>
        {withOutline && outlineOpen && (
          <Outline
            doc={doc}
            selected={selected}
            select={(id) => {
              select(id)
              if (narrow) {
                setOutlineOverride(false)
                outlineToggle.current?.focus()
              }
            }}
            add={view === "document" ? () => addArea() : undefined}
            expanded={expanded}
            toggle={(id) =>
              setExpanded((previous) => {
                const next = new Set(previous)
                if (next.has(id)) next.delete(id)
                else next.add(id)
                return next
              })
            }
          />
        )}
        {view === "document" ? (
          node ? (
            <AreaEditor
              key={node.id}
              {...editorProps}
              node={node}
              select={select}
              addArea={addArea}
              focusTitle={location.focus === "title"}
            />
          ) : (
            <FundamentalEditor {...editorProps} />
          )
        ) : view === "matrix" ? (
          <Matrix
            doc={doc}
            area={node}
            active={active}
            change={change}
            activate={activate}
            edit={(area, competency) => switchView("document", { area, competency })}
            settings={matrix.current}
          />
        ) : view === "preview" ? (
          <Preview
            doc={doc}
            area={node}
            active={active}
            options={preview}
            setOptions={setPreview}
          />
        ) : (
          <JsonView doc={doc} area={node} active={active} />
        )}
      </div>
    </main>
  )
}

function CollaborationStatus({ room }: { room: Room }) {
  const status = useSyncExternalStore(room.subscribeStatus, room.getStatus)
  const labels = {
    local: "Mit Tabs auf diesem Gerät verbunden",
    offline: "Server nicht erreichbar – nur lokale Tabs",
    online: "Mit dem Server verbunden",
    reconnecting: "Serververbindung unterbrochen",
  }
  return <p role="status">{labels[status]}</p>
}

function watchScreen(listener: () => void) {
  const media = matchMedia(narrowScreen)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}
