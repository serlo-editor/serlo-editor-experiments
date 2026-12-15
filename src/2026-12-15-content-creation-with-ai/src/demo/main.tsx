import { WorksheetAssistantContext } from "@editor/blocks/worksheet/authoring-assistant"
import { Worksheet } from "@editor/blocks/worksheet/Worksheet"
import { Editor, SerloEditor } from "@editor/editor"
import { isObject } from "@editor/utils"
import { ArrowUp, Sparkles } from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react"
import { createRoot } from "react-dom/client"

import { applyDraft, type Target } from "./worksheet-edits.ts"

import styles from "./Demo.module.css"
import theme from "@editor/editor/SerloEditor.module.css"

const editor = new Editor({
  schema: Worksheet,
  initialContent: Worksheet.createSnapshot({
    policy: Worksheet.fields.policy.defaultValue(),
    items: [],
  }),
})

const wholeWorksheet: Target = { kind: "worksheet" }
const starter =
  "Erstelle ein Arbeitsblatt zu Brüchen mit einer kurzen Einführung und zwei Aufgaben."

function Demo() {
  const [target, setTarget] = useState<Target>(wholeWorksheet)
  const [prompt, setPrompt] = useState("")
  const [turns, setTurns] = useState<{ prompt: string; result: string }[]>([])
  const [fixture, setFixture] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const composer = useRef<HTMLTextAreaElement>(null)
  const transcript = useRef<HTMLDivElement>(null)
  useSyncExternalStore(editor.subscribe, editor.getRevision)
  const scope = describeTarget(target)

  useEffect(() => {
    fetch("/api/generate")
      .then(async (response) => {
        const config: unknown = await response.json()
        setFixture(isObject(config) && config.fixture === true)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight
  }, [turns])

  return (
    <main className={`${theme.theme} ${styles.app}`}>
      <header className={styles.banner}>
        <Sparkles aria-hidden="true" size={24} />
        <h1>Arbeitsblatt mit KI</h1>
        <span className={styles.badge}>
          {fixture ? "Beispielmodus · feste Antworten" : "Lokaler Prototyp · Pi"}
        </span>
      </header>
      <div className={styles.workspace}>
        <section className={styles.chat} aria-labelledby="chat-heading">
          <h2 id="chat-heading">Chat</h2>
          <div className={styles.transcript} ref={transcript} role="log" aria-label="Chatverlauf">
            {turns.length === 0 && (
              <div className={styles.intro}>
                <p>
                  Beschreibe dein Arbeitsblatt. Du kannst es danach im Chat oder direkt im Editor
                  bearbeiten.
                </p>
                <button
                  type="button"
                  className={styles.example}
                  onClick={() => {
                    setPrompt(starter)
                    composer.current?.focus()
                  }}
                >
                  Beispiel: Arbeitsblatt zu Brüchen
                </button>
              </div>
            )}
            {turns.map((turn, index) => (
              <div className={styles.turn} key={index}>
                <p className={styles.user}>
                  <span>Du</span>
                  {turn.prompt}
                </p>
                <p className={styles.reply}>
                  <span>{fixture ? "Beispiel" : "KI"}</span>
                  {turn.result}
                </p>
              </div>
            ))}
          </div>
          <form className={styles.composer} onSubmit={send}>
            <div className={styles.scope}>
              <span aria-live="polite">Ziel: {scope}</span>
              {target.kind !== "worksheet" && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => selectTarget(wholeWorksheet)}
                >
                  Ganzes Arbeitsblatt wählen
                </button>
              )}
            </div>
            <label htmlFor="prompt">Was möchtest du erstellen oder ändern?</label>
            <textarea
              id="prompt"
              ref={composer}
              rows={3}
              maxLength={2000}
              value={prompt}
              readOnly={pending}
              onChange={(event) => setPrompt(event.currentTarget.value)}
            />
            <div className={styles.submit}>
              <span role="status">{pending ? "Arbeitsblatt wird vorbereitet …" : ""}</span>
              <button type="submit" disabled={pending || !prompt.trim()}>
                Senden <ArrowUp size={16} aria-hidden="true" />
              </button>
            </div>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </form>
        </section>
        <section className={styles.sheet} aria-labelledby="sheet-heading">
          <h2 id="sheet-heading">Arbeitsblatt</h2>
          <WorksheetAssistantContext.Provider value={selectTarget}>
            <SerloEditor editor={editor} />
          </WorksheetAssistantContext.Provider>
        </section>
      </div>
    </main>
  )

  function selectTarget(next: Target) {
    if (pending) return
    setTarget(next)
    setError("")
    composer.current?.focus()
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const request = prompt.trim()
    if (pending || !request) return
    const revision = editor.getRevision()
    setPending(true)
    setError("")
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: request,
          target,
          worksheet: editor.snapshot().content,
          previousPrompts: turns.slice(-4).map((turn) => turn.prompt),
        }),
      })
      const body: unknown = await response.json()
      if (!response.ok || !isObject(body) || !("draft" in body)) {
        throw new Error(
          isObject(body) && typeof body.error === "string" ? body.error : "Keine Antwort erhalten.",
        )
      }
      const count = applyDraft(editor, revision, target, body.draft)
      const result =
        target.kind === "worksheet"
          ? `Arbeitsblatt aktualisiert (${count} Elemente).`
          : target.kind === "replace"
            ? "Element geändert."
            : "Element an der gewählten Stelle eingefügt."
      setTurns((current) => [...current, { prompt: request, result }])
      setPrompt("")
      setTarget(wholeWorksheet)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Die Anfrage ist fehlgeschlagen.")
    } finally {
      setPending(false)
    }
  }
}

function describeTarget(target: Target) {
  if (target.kind === "worksheet") return "Ganzes Arbeitsblatt"
  if (target.kind === "insert" && target.beforeId === undefined) return "Am Ende einfügen"
  const anchor = target.kind === "replace" ? target.id : target.beforeId
  const position = editor.content.items.children().findIndex(({ id }) => id === anchor) + 1
  if (!position) return "Gewählte Stelle nicht mehr verfügbar"
  return target.kind === "replace"
    ? `Element ${position} ändern`
    : `Vor Element ${position} einfügen`
}

const root = document.getElementById("root")
if (!root) throw new Error("Missing app root")
createRoot(root).render(<Demo />)
