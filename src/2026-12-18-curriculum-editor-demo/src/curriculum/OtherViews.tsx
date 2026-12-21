import { Download } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"

import { contentDomains, processCompetencies } from "./catalog.ts"
import {
  exportArea,
  exportCompetency,
  updateSelection,
  type AreaNode,
  type CurriculumDocument,
} from "./document.ts"
import { fundamental } from "./DocumentView.tsx"
import { compactLabel, PreviewMetadata, type Commit } from "./Metadata.tsx"
import type { Competency, Curriculum, ID, LearningArea } from "./model.ts"
import { StaticRichText } from "./RichText.tsx"

import styles from "./Workspace.module.css"

const columns = [
  { field: "processCompetencyIds", vocabulary: processCompetencies, name: "Prozesskompetenzen" },
  { field: "contentDomainIds", vocabulary: contentDomains, name: "Gegenstandsbereiche" },
] as const
const fundamentalTitle = "Grundlegende Kompetenzen"

export function Matrix({
  doc,
  area,
  active,
  change,
  activate,
  edit,
  settings,
}: {
  doc: CurriculumDocument
  area: AreaNode | undefined
  active: ID | undefined
  change: Commit
  activate: (areaId: ID, id: ID) => void
  edit: (areaId: ID, id: ID) => void
  settings: { all: boolean; category: string; top: number; left: number }
}) {
  const [all, setAll] = useState(settings.all)
  const [chosen, setChosen] = useState(settings.category)
  const { field, vocabulary } =
    columns.find(({ vocabulary }) => vocabulary.id === chosen) ?? columns[0]
  const table = useRef<HTMLDivElement>(null)
  const fundamentalGroup = {
    id: fundamental,
    title: fundamentalTitle,
    items: doc.fundamentalCompetencies,
  }
  const areaGroup = (node: AreaNode) => ({
    id: node.id,
    title: areaTitle(node),
    items: node.competencies,
  })
  const groups = all
    ? [fundamentalGroup, ...doc.orderedAreas().map(areaGroup)].filter(({ items }) => items.length)
    : [area ? areaGroup(area) : fundamentalGroup]

  useLayoutEffect(() => {
    table.current?.scrollTo(settings.left, settings.top)
  }, [settings])

  return (
    <section className={styles.fullView}>
      <h2>Kompetenzmatrix</h2>
      <div className={styles.viewControls}>
        <p>{all ? "Gesamter Lehrplan" : area ? areaTitle(area) : fundamentalTitle}</p>
        <label>
          Kategorie{" "}
          <select
            value={chosen}
            onChange={(event) => {
              settings.category = event.target.value
              setChosen(settings.category)
            }}
          >
            {columns.map(({ vocabulary, name }) => (
              <option key={vocabulary.id} value={vocabulary.id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(event) => {
              settings.all = event.target.checked
              setAll(settings.all)
              table.current?.scrollTo(0, 0)
            }}
          />{" "}
          Alle Lernbereiche
        </label>
      </div>
      {groups.some(({ items }) => items.length) ? (
        <div
          ref={table}
          className={styles.tableScroll}
          tabIndex={0}
          role="region"
          aria-label="Kompetenzmatrix — scrollbar"
          onScroll={(event) => {
            settings.top = event.currentTarget.scrollTop
            settings.left = event.currentTarget.scrollLeft
          }}
        >
          <table className={styles.matrix}>
            <thead>
              <tr>
                <th scope="col">Kompetenz</th>
                {vocabulary.entries.map(({ id, label }) => (
                  <th key={id} scope="col" title={label} aria-label={label}>
                    {compactLabel(id, label)}
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map(({ id: areaId, title, items }) => (
              <tbody key={areaId}>
                {all && (
                  <tr>
                    <th
                      className={styles.matrixGroup}
                      scope="rowgroup"
                      colSpan={vocabulary.entries.length + 1}
                    >
                      {title}
                    </th>
                  </tr>
                )}
                {items.map(({ id, value }, index) => {
                  const description =
                    value.description.getEditor().state.doc.textContent ||
                    "Kompetenz ohne Beschreibung"
                  const ids = value[field].keys()
                  return (
                    <tr key={id} data-active={active === id || undefined}>
                      <th scope="row">
                        <button
                          type="button"
                          className={styles.inlineLink}
                          title={description}
                          onClick={() => edit(areaId, id)}
                        >
                          <span>{description}</span>
                        </button>
                      </th>
                      {vocabulary.entries.map(({ id: entryId, label }) => (
                        <td key={entryId}>
                          <label>
                            <input
                              type="checkbox"
                              aria-label={`${label} · Kompetenz ${index + 1} · ${title}`}
                              checked={ids.includes(entryId)}
                              onFocus={() => activate(areaId, id)}
                              onChange={(event) => {
                                activate(areaId, id)
                                const next = event.target.checked
                                  ? [...ids, entryId]
                                  : ids.filter((entry) => entry !== entryId)
                                change(() => updateSelection(value[field], ids, next))
                              }}
                            />
                          </label>
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            ))}
          </table>
        </div>
      ) : (
        <p>Noch keine Kompetenzen vorhanden.</p>
      )}
    </section>
  )
}

export function Preview({
  doc,
  area,
  active,
  options,
  setOptions,
}: {
  doc: CurriculumDocument
  area: AreaNode | undefined
  active: ID | undefined
  options: { all: boolean; assignments: boolean }
  setOptions: (options: { all: boolean; assignments: boolean }) => void
}) {
  const { all, assignments } = options
  return (
    <article className={styles.document}>
      <div className={styles.viewControls}>
        <label>
          <input
            type="checkbox"
            checked={assignments}
            onChange={(event) => setOptions({ ...options, assignments: event.target.checked })}
          />{" "}
          Zuordnungen anzeigen
        </label>
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(event) => setOptions({ ...options, all: event.target.checked })}
          />{" "}
          Gesamten Lehrplan anzeigen
        </label>
      </div>
      {(all || !area) && (
        <section className={styles.previewArea}>
          <h2>{fundamentalTitle}</h2>
          <Competencies
            items={doc.fundamentalCompetencies.map(exportCompetency)}
            active={active}
            assignments={assignments}
          />
        </section>
      )}
      {(all ? doc.learningAreas : area ? [area] : []).map((node) => (
        <PreviewArea
          key={node.id}
          area={exportArea(node)}
          code={node.code}
          level={2}
          active={active}
          assignments={assignments}
        />
      ))}
    </article>
  )
}

export function JsonView({
  doc,
  area,
  active,
}: {
  doc: CurriculumDocument
  area: AreaNode | undefined
  active: ID | undefined
}) {
  const [all, setAll] = useState(false)
  const [message, setMessage] = useState("")
  const competency = (area?.competencies ?? doc.fundamentalCompetencies).find(
    ({ id }) => id === active,
  )
  const entity = all
    ? doc.snapshot()
    : competency
      ? exportCompetency(competency)
      : area
        ? exportArea(area)
        : doc.fundamentalCompetencies.map(exportCompetency)
  const data = JSON.stringify(entity, null, 2)
  return (
    <section className={styles.fullView}>
      <h2>Lehrplan als JSON</h2>
      <div className={styles.viewControls}>
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(event) => {
              setAll(event.target.checked)
              setMessage("")
            }}
          />{" "}
          Gesamten Lehrplan anzeigen
        </label>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(data)
              setMessage("Kopiert.")
            } catch {
              setMessage(
                "Kopieren nicht verfügbar. Du kannst den Text markieren oder die Datei herunterladen.",
              )
            }
          }}
        >
          Kopieren
        </button>
        <button type="button" onClick={() => downloadJson(doc.snapshot())}>
          <Download size={17} aria-hidden="true" /> JSON herunterladen
        </button>
        <span role="status">{message}</span>
      </div>
      <pre className={styles.json} aria-label="Lehrplan-JSON" tabIndex={0}>
        {data}
      </pre>
    </section>
  )
}

export function downloadJson(snapshot: Curriculum) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" }),
  )
  const link = document.createElement("a")
  link.href = url
  link.download = `lehrplan-${snapshot.id}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function PreviewArea({
  area,
  code,
  level,
  active,
  assignments,
}: {
  area: LearningArea
  code: string
  level: number
  active: ID | undefined
  assignments: boolean
}) {
  return (
    <section className={styles.previewArea}>
      <p className={styles.identifier}>{code}</p>
      <div className={styles.areaHeader}>
        <div className={styles.previewHeading} role="heading" aria-level={level}>
          {area.title || "Lernbereich ohne Titel"}
        </div>
        {area.estimatedLessons !== undefined && (
          <span className={styles.hours}>{area.estimatedLessons} Std.</span>
        )}
      </div>
      {area.competencies.length > 0 && (
        <section className={styles.subsection} aria-label="Kompetenzerwartungen">
          <div className={styles.sectionHeading} role="heading" aria-level={level + 1}>
            Kompetenzerwartungen
          </div>
          <p className={styles.intro}>Die Schülerinnen und Schüler …</p>
          <Competencies items={area.competencies} active={active} assignments={assignments} />
        </section>
      )}
      {assignments && <PreviewMetadata data={area} />}
      {area.learningAreas.map((child, index) => (
        <PreviewArea
          key={child.id}
          area={child}
          code={`${code}.${index + 1}`}
          level={level + 1}
          active={active}
          assignments={assignments}
        />
      ))}
    </section>
  )
}

function Competencies({
  items,
  active,
  assignments,
}: {
  items: Competency[]
  active: ID | undefined
  assignments: boolean
}) {
  if (!items.length) return null
  return (
    <ul className={styles.competencies}>
      {items.map((item) => (
        <li
          key={item.id}
          id={`competency-${item.id}`}
          className={styles.competency}
          data-active={active === item.id || undefined}
        >
          <StaticRichText value={item.description} />
          {assignments && <PreviewMetadata data={item} />}
        </li>
      ))}
    </ul>
  )
}

function areaTitle(node: AreaNode) {
  return `${node.code} · ${node.value.title.get() || "Lernbereich ohne Titel"}`
}
