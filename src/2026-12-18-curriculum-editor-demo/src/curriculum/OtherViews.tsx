import { Download } from "lucide-react"
import { useState } from "react"

import { contentDomains, educationalGoals, processCompetencies } from "./catalog.ts"
import { updateSelection, type CurriculumDocument } from "./document.ts"
import { PreviewMetadata, type Commit } from "./Metadata.tsx"
import type { Competency, Curriculum, LearningArea } from "./model.ts"
import { StaticRichText } from "./RichText.tsx"

import styles from "./Workspace.module.css"

const columns = [
  { field: "processCompetencyIds", vocabulary: processCompetencies },
  { field: "contentDomainIds", vocabulary: contentDomains },
  { field: "educationalGoalIds", vocabulary: educationalGoals },
] as const

export function Matrix({ doc, change }: { doc: CurriculumDocument; change: Commit }) {
  const [chosen, setChosen] = useState<string>(processCompetencies.id)
  const { field, vocabulary } =
    columns.find((column) => column.vocabulary.id === chosen) ?? columns[0]
  const rows = doc
    .orderedAreas()
    .flatMap(({ code, competencies }) => competencies.map((node) => ({ code, node })))
  return (
    <section className={styles.fullView}>
      <div className={styles.eyebrow}>Zuordnungen bearbeiten</div>
      <h2>Kompetenzmatrix</h2>
      <label className={styles.parent}>
        Vokabular{" "}
        <select value={chosen} onChange={(event) => setChosen(event.target.value)}>
          {columns.map(({ vocabulary }) => (
            <option key={vocabulary.id} value={vocabulary.id}>
              {vocabulary.label}
            </option>
          ))}
        </select>
      </label>
      {rows.length ? (
        <div
          className={styles.tableScroll}
          tabIndex={0}
          role="region"
          aria-label="Kompetenzmatrix — horizontal scrollbar"
        >
          <table className={styles.matrix}>
            <thead>
              <tr>
                <th scope="col">Kompetenzerwartung</th>
                {vocabulary.entries.map(({ id, label }) => (
                  <th key={id} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ code, node }, index) => {
                const { value } = node
                const description =
                  value.description.getEditor().state.doc.textContent ||
                  "Kompetenz ohne Beschreibung"
                const ids = value[field].keys()
                return (
                  <tr key={node.id}>
                    <th scope="row">
                      <small>{code}</small> {description}
                    </th>
                    {vocabulary.entries.map(({ id, label }) => (
                      <td key={id}>
                        <input
                          type="checkbox"
                          aria-label={`${label} · Erwartung ${index + 1} · ${code}`}
                          checked={ids.includes(id)}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...ids, id]
                              : ids.filter((entry) => entry !== id)
                            change(() => updateSelection(value[field], ids, next))
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Noch keine Kompetenzerwartungen vorhanden.</p>
      )}
    </section>
  )
}

export function Preview({ snapshot }: { snapshot: Curriculum }) {
  return (
    <article className={styles.document}>
      <div className={styles.eyebrow}>Fachlehrplan · Vorschau</div>
      <h2>Grundlegende Kompetenzen</h2>
      <Competencies items={snapshot.fundamentalCompetencies} />
      <h2>Lernbereiche</h2>
      {snapshot.learningAreas.map((area, index) => (
        <PreviewArea key={area.id} area={area} code={`M${snapshot.grade} ${index + 1}`} level={3} />
      ))}
    </article>
  )
}

export function JsonView({ snapshot }: { snapshot: Curriculum }) {
  const data = JSON.stringify(snapshot, null, 2)
  const download = () => {
    const url = URL.createObjectURL(new Blob([data], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `lehrplan-${snapshot.id}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <section className={styles.fullView}>
      <div className={styles.eyebrow}>Dokument exportieren</div>
      <h2>Lehrplan als JSON</h2>
      <button type="button" className={styles.add} onClick={download}>
        <Download size={17} aria-hidden="true" /> JSON herunterladen
      </button>
      <pre className={styles.json} aria-label="Lehrplan-JSON" tabIndex={0}>
        {data}
      </pre>
    </section>
  )
}

function PreviewArea({ area, code, level }: { area: LearningArea; code: string; level: number }) {
  return (
    <section className={styles.previewArea}>
      <div className={styles.previewHeading} role="heading" aria-level={level}>
        {code} {area.title || "Lernbereich ohne Titel"}
      </div>
      {area.estimatedLessons !== undefined && (
        <p className={styles.muted}>ca. {area.estimatedLessons} Unterrichtsstunden</p>
      )}
      {area.competencies.length > 0 && (
        <>
          <p>Die Schülerinnen und Schüler …</p>
          <Competencies items={area.competencies} />
        </>
      )}
      <PreviewMetadata data={area} />
      {area.learningAreas.map((child, index) => (
        <PreviewArea key={child.id} area={child} code={`${code}.${index + 1}`} level={level + 1} />
      ))}
    </section>
  )
}

function Competencies({ items }: { items: Competency[] }) {
  if (!items.length) return null
  return (
    <ul className={styles.previewList}>
      {items.map((item) => (
        <li key={item.id}>
          <StaticRichText value={item.description} />
          <PreviewMetadata data={item} />
        </li>
      ))}
    </ul>
  )
}
