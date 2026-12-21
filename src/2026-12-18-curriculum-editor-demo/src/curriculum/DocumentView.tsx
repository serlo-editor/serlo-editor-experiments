import { ChevronDown, ChevronRight, Plus } from "lucide-react"
import { useState, type ReactNode } from "react"

import { Actions, Dialog } from "./Controls.tsx"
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
  add: (() => void) | undefined
  expanded: ReadonlySet<ID>
  toggle: (id: ID) => void
}) {
  return (
    <nav id="outline" className={styles.outline} aria-label="Gliederung">
      <h2>Gliederung</h2>
      <button
        type="button"
        className={styles.outlineLink}
        aria-current={selected === fundamental ? "location" : undefined}
        onClick={() => select(fundamental)}
      >
        Grundlegende Kompetenzen
      </button>
      {renderItems(doc.learningAreas)}
      {add && (
        <button type="button" className={styles.add} onClick={add}>
          <Plus size={16} aria-hidden="true" /> Lernbereich
        </button>
      )}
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
                    {open ? (
                      <ChevronDown size={16} aria-hidden="true" />
                    ) : (
                      <ChevronRight size={16} aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <span className={styles.outlineSpacer} />
                )}
                <button
                  type="button"
                  className={`${styles.outlineLink} ${styles.numbered}`}
                  aria-current={selected === node.id ? "location" : undefined}
                  onClick={() => select(node.id)}
                >
                  <span>{node.code.split(" ")[1]}</span> {title}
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

interface EditorProps {
  doc: CurriculumDocument
  change: Commit
  active: ID | undefined
  focusCompetency: ID | undefined
  activate: (id: ID) => void
}

export function AreaEditor({
  node,
  select,
  addArea,
  focusTitle,
  ...props
}: EditorProps & {
  node: AreaNode
  select: (id: ID) => void
  addArea: (parentId: ID) => void
  focusTitle: boolean
}) {
  const { doc, change } = props
  const title = node.value.title.get()
  const parentId = doc.parentOf(node.id)
  const parent = doc.areas.get(parentId)
  const hours = node.value.estimatedLessons.get()
  return (
    <article className={styles.document}>
      <p className={styles.identifier}>
        {parent && (
          <>
            <button type="button" className={styles.inlineLink} onClick={() => select(parent.id)}>
              {parent.value.title.get() || parent.code}
            </button>{" "}
            /{" "}
          </>
        )}
        {node.code}
      </p>
      <div className={styles.areaHeader}>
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
        <div className={styles.actions}>
          <label className={styles.hours}>
            <input
              type="number"
              min="0"
              step="1"
              aria-label="Unterrichtsstunden"
              value={hours ?? ""}
              onChange={(event) => {
                const { value, valueAsNumber, validity } = event.target
                if (validity.badInput) return
                if (value === "") node.value.estimatedLessons.set(null)
                else if (Number.isSafeInteger(valueAsNumber) && valueAsNumber >= 0)
                  node.value.estimatedLessons.set(valueAsNumber)
              }}
            />{" "}
            Std.
          </label>
          <AreaActions node={node} doc={doc} change={change} select={select} addArea={addArea} />
        </div>
      </div>
      {node.learningAreas.length > 0 && <ChildAreas node={node} select={select} change={change} />}
      <CompetencyList
        title="Kompetenzerwartungen"
        parentId={node.id}
        items={node.competencies}
        intro="Die Schülerinnen und Schüler …"
        {...props}
      />
      <div className={styles.subsection}>
        <AreaMetadata value={node.value} change={change} />
      </div>
    </article>
  )
}

export function FundamentalEditor(props: EditorProps) {
  return (
    <article className={styles.document}>
      <h2>Grundlegende Kompetenzen</h2>
      <CompetencyList
        title="Grundlegende Kompetenzen"
        parentId={fundamental}
        items={props.doc.fundamentalCompetencies}
        {...props}
      />
    </article>
  )
}

function AreaActions({
  node,
  doc,
  change,
  select,
  addArea,
}: Pick<EditorProps, "doc" | "change"> & {
  node: AreaNode
  select: (id: ID) => void
  addArea: (parentId: ID) => void
}) {
  const [dialog, setDialog] = useState<"move" | "delete">()
  const parentId = doc.parentOf(node.id)
  const [destination, setDestination] = useState(parentId)
  const siblings = doc.siblingsOf(node.id)
  const index = siblings.indexOf(node.id)
  const close = () => setDialog(undefined)
  return (
    <>
      <Actions label={`Aktionen für Lernbereich ${node.code}`}>
        <button type="button" onClick={() => addArea(node.id)}>
          Unterlernbereich hinzufügen
        </button>
        <button
          type="button"
          disabled={index < 1}
          onClick={() => change(() => doc.moveArea(node.id, -1))}
        >
          Nach oben
        </button>
        <button
          type="button"
          disabled={index >= siblings.length - 1}
          onClick={() => change(() => doc.moveArea(node.id, 1))}
        >
          Nach unten
        </button>
        <button
          type="button"
          onClick={() => {
            setDestination(parentId)
            setDialog("move")
          }}
        >
          Verschieben …
        </button>
        <button type="button" onClick={() => setDialog("delete")}>
          Löschen …
        </button>
      </Actions>
      {dialog === "move" && (
        <Dialog title="Lernbereich verschieben" close={close}>
          <p>Der Inhalt und die Zuordnungen bleiben erhalten.</p>
          <form
            className={styles.dialogForm}
            onSubmit={(event) => {
              event.preventDefault()
              change(() => doc.reparent(node.id, destination))
              select(node.id)
              close()
            }}
          >
            <label>
              Neuer Ort{" "}
              <select value={destination} onChange={(event) => setDestination(event.target.value)}>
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
            <div className={styles.actions}>
              <button type="button" onClick={close}>
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={destination === parentId || !doc.canReparent(node.id, destination)}
              >
                Verschieben
              </button>
            </div>
          </form>
        </Dialog>
      )}
      {dialog === "delete" && (
        <Dialog title="Lernbereich löschen?" close={close}>
          <p>
            Auch enthaltene Kompetenzen und Unterlernbereiche werden gelöscht. Du kannst das Löschen
            rückgängig machen.
          </p>
          <div className={`${styles.actions} ${styles.dialogForm}`}>
            <button type="button" onClick={close}>
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => {
                change(() => doc.removeArea(node.id))
                select(parentId)
              }}
            >
              Löschen
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

function ChildAreas({
  node,
  select,
  change,
}: {
  node: AreaNode
  select: (id: ID) => void
  change: Commit
}) {
  const children = node.learningAreas.map(({ id, code, value }) => ({
    id,
    code,
    title: value.title.get(),
    hours: value.estimatedLessons.get(),
  }))
  const complete = children.every(({ hours }) => hours !== null)
  const hours = node.value.estimatedLessons.get()
  const sum = children.reduce((total, child) => total + (child.hours ?? 0), 0)
  const difference = hours === null ? 0 : hours - sum
  return (
    <section className={styles.subsection} aria-label="Unterlernbereiche">
      <h3>Unterlernbereiche</h3>
      <ul className={styles.childAreas}>
        {children.map((child) => (
          <li key={child.id}>
            <button type="button" className={styles.inlineLink} onClick={() => select(child.id)}>
              {child.code} {child.title || "Lernbereich ohne Titel"}
            </button>
            <span>{child.hours === null ? "offen" : `${child.hours} Std.`}</span>
          </li>
        ))}
      </ul>
      <p className={styles.childTotal} role="status">
        {complete ? "Summe" : "Zwischensumme (Zeitrichtwerte fehlen)"} <strong>{sum} Std.</strong>
      </p>
      {complete && difference !== 0 && (
        <div className={styles.notice}>
          <p role="status">
            ⚠ {Math.abs(difference)} Std.{" "}
            {difference > 0 ? "noch nicht zugeordnet." : "über dem Zeitrichtwert."}
          </p>
          <button type="button" onClick={() => change(() => node.value.estimatedLessons.set(sum))}>
            Zeitrichtwert auf {sum} Std. anpassen
          </button>
        </div>
      )}
    </section>
  )
}

function CompetencyList({
  items,
  parentId,
  title,
  intro,
  doc,
  change,
  active,
  focusCompetency,
  activate,
}: EditorProps & { items: CompetencyNode[]; parentId: ID; title: string; intro?: string }) {
  const [focus, setFocus] = useState<ID>()
  const add = (copy?: CompetencyNode) => {
    const id = change(() => doc.addCompetency(parentId, copy))
    setFocus(id)
    activate(id)
  }
  const singular = parentId === fundamental ? "Grundlegende Kompetenz" : "Kompetenzerwartung"
  return (
    <section className={styles.subsection} aria-label={title}>
      {intro && (
        <>
          <h3>{title}</h3>
          {items.length > 0 && <p className={styles.intro}>{intro}</p>}
        </>
      )}
      {items.length > 0 && (
        <ul className={styles.competencies}>
          {items.map((item, index) => (
            <li
              key={item.id}
              id={`competency-${item.id}`}
              className={styles.competency}
              data-active={active === item.id || undefined}
              onFocus={() => {
                if (focus !== item.id) setFocus(undefined)
                activate(item.id)
              }}
            >
              <RichTextField
                value={item.value.description}
                label={`${singular} ${index + 1}: Beschreibung`}
                focus={focus === item.id || focusCompetency === item.id}
              />
              <div className={styles.competencyBar}>
                <CompetencyMetadata value={item.value} change={change} />
                <Actions label={`Aktionen für ${singular} ${index + 1}`}>
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => change(() => doc.moveCompetency(item.id, -1))}
                  >
                    Nach oben
                  </button>
                  <button
                    type="button"
                    disabled={index === items.length - 1}
                    onClick={() => change(() => doc.moveCompetency(item.id, 1))}
                  >
                    Nach unten
                  </button>
                  <button type="button" onClick={() => add(item)}>
                    Duplizieren
                  </button>
                  <button type="button" onClick={() => change(() => doc.removeCompetency(item.id))}>
                    Löschen
                  </button>
                </Actions>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className={styles.add} onClick={() => add()}>
        <Plus size={16} aria-hidden="true" /> Kompetenz hinzufügen
      </button>
    </section>
  )
}
