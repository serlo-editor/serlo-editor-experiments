import { Braces, Eye, FilePenLine, Redo2, Table2, Undo2, Users } from "lucide-react"
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react"

import { schoolTypes, sourceUrl, subjects } from "./catalog.ts"
import { CurriculumDocument } from "./document.ts"
import { AreaEditor, FundamentalEditor, fundamental, Outline } from "./DocumentView.tsx"
import { label } from "./Metadata.tsx"
import type { ID } from "./model.ts"
import { JsonView, Matrix, Preview } from "./OtherViews.tsx"
import { openLocalRoom, type Session } from "./session.ts"

import styles from "./Workspace.module.css"
import theme from "@editor/editor/SerloEditor.module.css"

const views = [
  { id: "document", label: "Dokument", Icon: FilePenLine },
  { id: "matrix", label: "Matrix", Icon: Table2 },
  { id: "preview", label: "Vorschau", Icon: Eye },
  { id: "json", label: "JSON", Icon: Braces },
] as const

export function App() {
  const [session, setSession] = useState<Session>()
  useEffect(() => {
    const next = openLocalRoom()
    setSession(next)
    window.addEventListener("pagehide", next.leave)
    window.addEventListener("pageshow", next.rejoin)
    return () => {
      window.removeEventListener("pagehide", next.leave)
      window.removeEventListener("pageshow", next.rejoin)
      next.close()
    }
  }, [])
  return session ? (
    <Workspace session={session} />
  ) : (
    <main className={`${theme.theme} ${styles.workspace}`} aria-busy="true">
      Lehrplan wird geladen …
    </main>
  )
}

function Workspace({ session }: { session: Session }) {
  const { editor, history, awareness, change } = session
  const revision = useSyncExternalStore(editor.subscribe, editor.getRevision)
  const doc = useMemo(() => new CurriculumDocument(editor), [editor, revision])
  const watchPresence = useCallback(
    (listener: () => void) => {
      awareness.on("change", listener)
      return () => awareness.off("change", listener)
    },
    [awareness],
  )
  const participants = useSyncExternalStore(watchPresence, () => awareness.getStates().size)
  const [view, setView] = useState<(typeof views)[number]["id"]>("document")
  const [selected, setSelected] = useState<ID>("daten")
  const [focusTitle, setFocusTitle] = useState<ID>()
  const [expanded, setExpanded] = useState<ReadonlySet<ID>>(() => new Set(["terme", "symmetrie"]))
  const node = doc.areas.get(selected)
  const title = `${label(subjects, editor.content.subjectId.get())} ${editor.content.grade.get()} · ${label(schoolTypes, editor.content.schoolTypeId.get())}`

  function select(id: ID) {
    setSelected(id)
    setFocusTitle(undefined)
    const current = new CurriculumDocument(editor)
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
  function addArea(parentId = fundamental) {
    const id = change(() => doc.addArea(parentId))
    select(id)
    setFocusTitle(id)
  }
  function shortcuts(event: KeyboardEvent) {
    if ((!event.metaKey && !event.ctrlKey) || event.altKey) return
    const key = event.key.toLowerCase()
    if (key !== "z" && key !== "y") return
    if (event.target instanceof HTMLInputElement && event.target.type === "search") return
    event.preventDefault()
    if ((key === "z" && event.shiftKey) || key === "y") history.redo()
    else history.undo()
  }

  return (
    <main className={`${theme.theme} ${styles.workspace}`} onKeyDownCapture={shortcuts}>
      <header className={styles.header}>
        <div>
          <div className={styles.eyebrow}>Lehrplaneditor</div>
          <h1>{title}</h1>
        </div>
        <div className={styles.actions}>
          <span
            className={styles.presence}
            title="Lokale Zusammenarbeit in Tabs dieses Browsers"
            role="status"
          >
            <Users size={16} aria-hidden="true" /> {participants}{" "}
            {participants === 1 ? "Tab" : "Tabs"}
          </span>
          <button
            type="button"
            title="Rückgängig (Strg/⌘ + Z)"
            disabled={!history.canUndo()}
            onClick={() => history.undo()}
          >
            <Undo2 size={17} aria-hidden="true" /> Rückgängig
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Wiederholen"
            title="Wiederholen (Strg/⌘ + Umschalt + Z)"
            disabled={!history.canRedo()}
            onClick={() => history.redo()}
          >
            <Redo2 size={17} aria-hidden="true" />
          </button>
        </div>
      </header>
      <nav className={styles.views} aria-label="Ansicht">
        {views.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
            <Icon size={17} aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>
      <p className={styles.provenance}>
        <a href={sourceUrl}>LehrplanPLUS</a> als Vorlage für Gliederung und Zeitrichtwerte.
        Kompetenztexte, Zuordnungen, Verweise und Materialien sind Mock-Daten.
      </p>
      {view === "document" ? (
        <div className={styles.layout}>
          <Outline
            doc={doc}
            selected={node?.id ?? fundamental}
            select={select}
            add={addArea}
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
          {node ? (
            <AreaEditor
              key={node.id}
              doc={doc}
              node={node}
              change={change}
              select={select}
              addArea={addArea}
              focusTitle={node.id === focusTitle}
            />
          ) : (
            <FundamentalEditor doc={doc} change={change} />
          )}
        </div>
      ) : view === "matrix" ? (
        <Matrix doc={doc} change={change} />
      ) : view === "preview" ? (
        <Preview snapshot={doc.snapshot()} />
      ) : (
        <JsonView snapshot={doc.snapshot()} />
      )}
    </main>
  )
}
