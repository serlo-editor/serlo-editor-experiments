import { useEffect, useMemo, useState } from "react"

import { Editor } from "../editor"
import { FocusedUnit } from "../editor/focused-unit"
import { createBackend, fallBackToLocal } from "../sync"
import { type ExerciseType, exerciseTypes } from "./initial-content"
import { useViewers } from "./presence"
import { Preview } from "./Preview"
import { type DemoSession, openDemoSessions } from "./sessions"
import { SyncedEditorPreview } from "./SyncedEditorPreview"

export default function App() {
  const [sessionsByType, setSessionsByType] = useState<Map<ExerciseType, DemoSession> | null>(null)
  const [exerciseType, setExerciseType] = useState<ExerciseType>("single-choice")
  const [connectionError, setConnectionError] = useState<string | null>(null)
  const [focusedId, focus] = useState<string | null>(null)
  const focusedUnit = useMemo(() => ({ id: focusedId, focus }), [focusedId])

  // every exercise type has its own room, so switching keeps its state
  useEffect(() => {
    let closed = false
    // Unreachable servers (offline despite `navigator.onLine`, blocked, down) end in a timeout.
    const pending = openDemoSessions(createBackend()).catch((error: unknown) => {
      if (closed) throw error
      return openDemoSessions(fallBackToLocal(String(error)))
    })
    pending.then(
      (next) => {
        if (!closed) setSessionsByType(next)
      },
      (error: unknown) => {
        if (!closed) setConnectionError(String(error))
      },
    )
    return () => {
      closed = true
      pending.then(
        (next) => next.forEach((demo) => demo.close()),
        () => {},
      )
    }
  }, [])

  const viewers = useViewers(sessionsByType, exerciseType)

  const session = sessionsByType?.get(exerciseType)?.session
  if (connectionError)
    return <main className="app">Verbindung fehlgeschlagen: {connectionError}</main>
  if (!session)
    return (
      <main className="app app--loading" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        Loading...
      </main>
    )

  return (
    <main className="app">
      <header className="app__header">
        <h1>Serlo Editor</h1>
        <nav className="app__types" aria-label="Aufgabentyp">
          {exerciseTypes.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === exerciseType}
              onClick={() => setExerciseType(id)}
            >
              {label}
              {viewers.get(id)?.length ? (
                <span className="app__viewers">
                  {viewers.get(id)?.map(({ clientId, name, color }) => (
                    <span
                      key={clientId}
                      className="app__viewer"
                      style={{ backgroundColor: color }}
                      title={name}
                    />
                  ))}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      </header>

      <FocusedUnit value={focusedUnit}>
        <SyncedEditorPreview key={exerciseType}>
          <Editor session={session} showName={false} />
          <Preview session={session} />
        </SyncedEditorPreview>
      </FocusedUnit>
    </main>
  )
}
