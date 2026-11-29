import { useState } from "react"

import { ScrollSync } from "./ScrollSync"

import styles from "./app.module.css"

type Block = {
  id: string
  title: string
  body: string
  kind: "text" | "exercise" | "choice"
  options?: string[]
}

const initialBlocks: Block[] = [
  {
    id: "introduction",
    title: "Die Welt der Bienen",
    body: "Bienen gehören zu den wichtigsten Bestäubern unserer Erde. In diesem Arbeitsblatt lernst du, wie ein Bienenvolk lebt und warum seine Arbeit für Pflanzen und Menschen unverzichtbar ist.",
    kind: "text",
  },
  {
    id: "colony",
    title: "1 · Ein Volk, viele Aufgaben",
    body: "Ein Bienenvolk besteht aus einer Königin, vielen Arbeiterinnen und einigen Drohnen. Jede Biene übernimmt im Laufe ihres Lebens unterschiedliche Aufgaben. Junge Arbeiterinnen pflegen die Brut, ältere sammeln Nektar und Pollen.",
    kind: "text",
  },
  {
    id: "roles",
    title: "2 · Wer macht was?",
    body: "Welche Aufgabe übernimmt die Bienenkönigin im Volk? Kreuze die richtige Antwort an.",
    kind: "choice",
    options: ["Sie legt Eier.", "Sie baut alle Waben.", "Sie sammelt Nektar."],
  },
  {
    id: "flowers",
    title: "3 · Von Blüte zu Blüte",
    body: "Beim Sammeln von Nektar bleiben Pollenkörner am Körper der Biene hängen. Besucht sie die nächste Blüte, überträgt sie einen Teil davon. Diesen Vorgang nennt man Bestäubung.",
    kind: "text",
  },
  {
    id: "pollination",
    title: "4 · Denk nach",
    body: "Erkläre mit eigenen Worten, warum die Bestäubung für Obstbäume wichtig ist.",
    kind: "exercise",
  },
  {
    id: "honey",
    title: "5 · Wie entsteht Honig?",
    body: "Sammelbienen transportieren Nektar in ihrem Honigmagen zum Stock. Dort geben sie ihn an andere Arbeiterinnen weiter. Sie entziehen ihm Wasser und lagern ihn in Waben, bis daraus Honig wird.",
    kind: "text",
  },
  {
    id: "honey-question",
    title: "6 · Reihenfolge prüfen",
    body: "Was passiert zuerst auf dem Weg vom Nektar zum Honig?",
    kind: "choice",
    options: [
      "Der Honig wird in Waben gelagert.",
      "Die Biene sammelt Nektar.",
      "Wasser wird entzogen.",
    ],
  },
  {
    id: "communication",
    title: "7 · Der Schwänzeltanz",
    body: "Bienen können ihren Artgenossinnen zeigen, wo sie Nahrung gefunden haben. Mit einem Tanz teilen sie Richtung und Entfernung einer ergiebigen Blütenquelle mit.",
    kind: "text",
  },
  {
    id: "environment",
    title: "8 · Bienen schützen",
    body: "Blühende Pflanzen bieten Nahrung. Auch ein Verzicht auf Pestizide und geeignete Nistplätze helfen Wildbienen und Honigbienen. Schon ein kleiner Balkon kann einen Unterschied machen.",
    kind: "text",
  },
  {
    id: "reflection",
    title: "9 · Deine Idee",
    body: "Überlege dir eine Maßnahme, mit der du Bienen in deiner Umgebung unterstützen könntest. Beschreibe deine Idee und begründe sie.",
    kind: "exercise",
  },
]

export default function App() {
  const [blocks, setBlocks] = useState(initialBlocks)

  function update(id: string, changes: Partial<Block>) {
    setBlocks((current) =>
      current.map((block) => (block.id === id ? { ...block, ...changes } : block)),
    )
  }

  return (
    <main className={styles.app}>
      <header className={styles.appHeader}>
        <div>
          <span className={styles.eyebrow}>SERLO · EXPERIMENT</span>
          <h1>ScrollSync</h1>
        </div>
        <p>Scroll in either pane. Matching worksheet sections stay aligned.</p>
      </header>
      <div className={styles.paneLabels} aria-hidden="true">
        <span>✎ &nbsp; Editor</span>
        <span>◉ &nbsp; Vorschau</span>
      </div>
      <ScrollSync>
        <div className={styles.editorDocument}>
          <div className={styles.documentKicker}>ARBEITSBLATT · BIOLOGIE</div>
          {blocks.map((block, index) => (
            <section className={styles.editorCard} data-sync-id={block.id} key={block.id}>
              <span className={styles.blockLabel}>
                BLOCK {String(index + 1).padStart(2, "0")} ·{" "}
                {block.kind === "text" ? "TEXT" : "AUFGABE"}
              </span>
              <label>
                Überschrift
                <input
                  value={block.title}
                  onChange={(event) => update(block.id, { title: event.target.value })}
                />
              </label>
              <label>
                Inhalt
                <textarea
                  rows={4}
                  value={block.body}
                  onChange={(event) => update(block.id, { body: event.target.value })}
                />
              </label>
              {block.options?.map((option, optionIndex) => (
                <label key={optionIndex}>
                  Antwort {optionIndex + 1}
                  <input
                    value={option}
                    onChange={(event) =>
                      update(block.id, {
                        options: block.options?.map((value, index) =>
                          index === optionIndex ? event.target.value : value,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </section>
          ))}
          <p className={styles.endNote}>Ende des Arbeitsblatts</p>
        </div>
        <div className={styles.previewDocument}>
          <div className={styles.documentKicker}>BIOLOGIE · ARBEITSBLATT</div>
          {blocks.map((block) => (
            <section className={styles.previewBlock} data-sync-id={block.id} key={block.id}>
              <h2>{block.title}</h2>
              <p>{block.body}</p>
              {block.kind === "choice" && (
                <fieldset>
                  <legend>Wähle eine Antwort</legend>
                  {block.options?.map((option, index) => (
                    <label className={styles.choice} key={index}>
                      <input type="radio" name={block.id} /> {option}
                    </label>
                  ))}
                </fieldset>
              )}
              {block.kind === "exercise" && (
                <textarea
                  aria-label={`Antwort zu ${block.title}`}
                  placeholder="Deine Antwort …"
                  rows={5}
                />
              )}
            </section>
          ))}
          <p className={styles.endNote}>Geschafft! Du bist am Ende des Arbeitsblatts.</p>
        </div>
      </ScrollSync>
    </main>
  )
}
