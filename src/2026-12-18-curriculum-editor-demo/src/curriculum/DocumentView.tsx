import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  ListTree,
  Plus,
  Trash2,
} from "lucide-react"
import { useState, type ReactNode } from "react"

import type { CurriculumDocument, AreaNode, CompetencyNode } from "./document.ts"
import { AreaMetadata, CompetencyMetadata, type Commit } from "./Metadata.tsx"
import type { ID } from "./model.ts"
import { RichTextField } from "./RichText.tsx"

import styles from "./Workspace.module.css"

export const fundamental = ""

export function Outline({
  doc,
  selected,
  select,
  add,
  expanded,
  toggle,
}: {
  doc: CurriculumDocument
  selected: ID
  select: (id: ID) => void
  add: () => void
  expanded: ReadonlySet<ID>
  toggle: (id: ID) => void
}) {
  return (
    <nav className={styles.outline} aria-label="Gliederung">
      <h2>
        <ListTree size={18} aria-hidden="true" /> Gliederung
      </h2>
      <button
        type="button"
        className={styles.outlineLink}
        aria-current={selected === fundamental ? "location" : undefined}
        onClick={() => select(fundamental)}
      >
        Grundlegende Kompetenzen
      </button>
      <h3>Fachlehrplan</h3>
      {renderItems(doc.learningAreas)}
      <button type="button" className={styles.add} onClick={add}>
        <Plus size={16} aria-hidden="true" /> Lernbereich
      </button>
    </nav>
  )

  function renderItems(nodes: AreaNode[]): ReactNode {
    if (!nodes.length) return null
    return (
      <ul>
        {nodes.map((node) => {
          const open = expanded.has(node.id)
          const title = node.value.title.get() || "Lernbereich ohne Titel"
          return (
            <li key={node.id}>
              <div className={styles.outlineRow}>
                {node.learningAreas.length > 0 ? (
                  <button
                    type="button"
                    className={styles.disclose}
                    title={`Unterlernbereiche: ${title}`}
                    aria-label={`Unterlernbereiche: ${title}`}
                    aria-expanded={open}
                    onClick={() => toggle(node.id)}
                  >
                    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                ) : (
                  <span className={styles.outlineSpacer} />
                )}
                <button
                  type="button"
                  className={styles.outlineLink}
                  aria-current={selected === node.id ? "location" : undefined}
                  onClick={() => select(node.id)}
                >
                  <span>{node.code}</span> {title}
                </button>
              </div>
              {open && renderItems(node.learningAreas)}
            </li>
          )
        })}
      </ul>
    )
  }
}

export function AreaEditor({
  doc,
  node,
  change,
  select,
  addArea,
  focusTitle,
}: {
  doc: CurriculumDocument
  node: AreaNode
  change: Commit
  select: (id: ID) => void
  addArea: (parentId: ID) => void
  focusTitle: boolean
}) {
  const [confirm, setConfirm] = useState(false)
  const title = node.value.title.get()
  const siblings = doc.siblingsOf(node.id)
  const index = siblings.indexOf(node.id)
  const parentId = doc.parentOf(node.id)
  const hours = node.value.estimatedLessons.get()
  const sum = node.learningAreas.reduce(
    (total, child) => total + (child.value.estimatedLessons.get() ?? 0),
    0,
  )
  const measured = node.learningAreas.filter(
    (child) => child.value.estimatedLessons.get() !== null,
  ).length
  return (
    <article className={styles.document}>
      <div className={styles.eyebrow}>Lernbereich · {node.code}</div>
      <h2 aria-label={`${node.code} ${title}`}>
        <textarea
          rows={1}
          className={styles.titleInput}
          aria-label="Titel des Lernbereichs"
          placeholder="Lernbereich ohne Titel"
          value={title}
          autoFocus={focusTitle}
          onChange={(event) => node.value.title.set(event.target.value.replace(/\n/g, " "))}
        />
      </h2>
      <div className={styles.areaControls}>
        <label className={styles.hours}>
          Unterrichtsstunden{" "}
          <input
            type="number"
            min="0"
            step="1"
            value={hours ?? ""}
            onChange={(event) => {
              const { value, valueAsNumber, validity } = event.target
              if (validity.badInput) return
              if (value === "") node.value.estimatedLessons.set(null)
              else if (Number.isSafeInteger(valueAsNumber) && valueAsNumber >= 0)
                node.value.estimatedLessons.set(valueAsNumber)
            }}
          />
        </label>
        <div className={styles.actions} role="group" aria-label="Lernbereich anordnen">
          <IconButton
            title="Lernbereich nach oben"
            disabled={index < 1}
            run={() => change(() => doc.moveArea(node.id, -1))}
          >
            <ArrowUp size={16} />
          </IconButton>
          <IconButton
            title="Lernbereich nach unten"
            disabled={index >= siblings.length - 1}
            run={() => change(() => doc.moveArea(node.id, 1))}
          >
            <ArrowDown size={16} />
          </IconButton>
          <label className={styles.parent}>
            Einordnen unter{" "}
            <select
              value={parentId}
              onChange={(event) => {
                change(() => doc.reparent(node.id, event.target.value))
                select(node.id)
              }}
            >
              <option value={fundamental}>Fachlehrplan (oberste Ebene)</option>
              {doc
                .orderedAreas()
                .filter(({ id }) => doc.canReparent(node.id, id))
                .map(({ id, code, value }) => (
                  <option key={id} value={id}>
                    {code} {value.title.get()}
                  </option>
                ))}
            </select>
          </label>
          <IconButton title="Lernbereich löschen" run={() => setConfirm(true)}>
            <Trash2 size={16} />
          </IconButton>
        </div>
      </div>
      {confirm && (
        <div className={styles.notice} role="group" aria-label="Löschen bestätigen">
          <p>Lernbereich samt Unterlernbereichen und Kompetenzen löschen?</p>
          <button
            type="button"
            onClick={() => {
              change(() => doc.removeArea(node.id))
              select(parentId)
            }}
          >
            Löschen
          </button>{" "}
          <button type="button" onClick={() => setConfirm(false)}>
            Abbrechen
          </button>
        </div>
      )}
      {node.learningAreas.length > 0 && (
        <p className={styles.muted} role="status">
          Summe der Unterlernbereiche: {sum} Std.
          {measured < node.learningAreas.length ? " (nicht alle Zeitrichtwerte eingetragen)" : ""}
          {hours !== null && sum !== hours ? ` · Abweichung zum Zeitrichtwert (${hours} Std.)` : ""}
        </p>
      )}
      <CompetencyList
        title="Kompetenzerwartungen"
        parentId={node.id}
        items={node.competencies}
        intro="Die Schülerinnen und Schüler …"
        doc={doc}
        change={change}
      />
      <section className={styles.subsection} aria-label="Unterlernbereiche">
        {node.learningAreas.length > 0 && (
          <>
            <h3>Unterlernbereiche</h3>
            <ul>
              {node.learningAreas.map(({ id, code, value }) => (
                <li key={id}>
                  <button type="button" className={styles.inlineLink} onClick={() => select(id)}>
                    {code} {value.title.get() || "Lernbereich ohne Titel"}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <button type="button" className={styles.add} onClick={() => addArea(node.id)}>
          <Plus size={16} aria-hidden="true" /> Unterlernbereich
        </button>
      </section>
      <div className={styles.subsection}>
        <AreaMetadata value={node.value} change={change} />
      </div>
    </article>
  )
}

export function FundamentalEditor({ doc, change }: { doc: CurriculumDocument; change: Commit }) {
  return (
    <article className={styles.document}>
      <div className={styles.eyebrow}>Jahrgangsstufenprofil</div>
      <h2>Grundlegende Kompetenzen</h2>
      <CompetencyList
        title="Grundlegende Kompetenzen"
        parentId={fundamental}
        items={doc.fundamentalCompetencies}
        doc={doc}
        change={change}
      />
    </article>
  )
}

function CompetencyList({
  items,
  parentId,
  title,
  intro,
  doc,
  change,
}: {
  items: CompetencyNode[]
  parentId: ID
  title: string
  intro?: string
  doc: CurriculumDocument
  change: Commit
}) {
  const [focus, setFocus] = useState<ID>()
  const add = (copy?: CompetencyNode) => change(() => setFocus(doc.addCompetency(parentId, copy)))
  const singular = parentId === fundamental ? "Grundlegende Kompetenz" : "Kompetenzerwartung"
  return (
    <section className={styles.subsection} aria-label={title}>
      {intro && (
        <>
          <h3>{title}</h3>
          {items.length > 0 && <p className={styles.muted}>{intro}</p>}
        </>
      )}
      {items.length > 0 && (
        <ol className={styles.competencies}>
          {items.map((item, index) => (
            <li key={item.id} className={styles.competency}>
              <div className={styles.competencyBar}>
                <span>
                  {singular} {index + 1}
                </span>
                <div
                  className={styles.actions}
                  role="group"
                  aria-label={`Aktionen für ${singular} ${index + 1}`}
                >
                  <IconButton
                    title="Kompetenz nach oben"
                    disabled={index === 0}
                    run={() => change(() => doc.moveCompetency(item.id, -1))}
                  >
                    <ArrowUp size={15} />
                  </IconButton>
                  <IconButton
                    title="Kompetenz nach unten"
                    disabled={index === items.length - 1}
                    run={() => change(() => doc.moveCompetency(item.id, 1))}
                  >
                    <ArrowDown size={15} />
                  </IconButton>
                  <IconButton title="Kompetenz duplizieren" run={() => add(item)}>
                    <Copy size={15} />
                  </IconButton>
                  <IconButton
                    title="Kompetenz löschen"
                    run={() => change(() => doc.removeCompetency(item.id))}
                  >
                    <Trash2 size={15} />
                  </IconButton>
                </div>
              </div>
              <RichTextField
                value={item.value.description}
                label={`${singular} ${index + 1}: Beschreibung`}
                focus={focus === item.id}
              />
              <CompetencyMetadata value={item.value} change={change} />
            </li>
          ))}
        </ol>
      )}
      <button type="button" className={styles.add} onClick={() => add()}>
        <Plus size={16} aria-hidden="true" /> {singular} hinzufügen
      </button>
    </section>
  )
}

function IconButton({
  title,
  run,
  disabled,
  children,
}: {
  title: string
  run: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className={styles.iconButton}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={run}
    >
      {children}
    </button>
  )
}
