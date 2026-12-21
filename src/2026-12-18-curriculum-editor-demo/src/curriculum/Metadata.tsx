import { FileText, Link2, Plus } from "lucide-react"
import { useRef, useState } from "react"

import {
  contentDomains,
  educationalGoals,
  processCompetencies,
  references,
  resources,
  subjects,
} from "./catalog.ts"
import { Dialog } from "./Controls.tsx"
import {
  updateSelection,
  type Selection,
  type StoredArea,
  type StoredCompetency,
} from "./document.ts"
import type { Competency, ID, Metadata, Vocabulary } from "./model.ts"

import styles from "./Metadata.module.css"

const compactLabels = new Map([
  ["formal", "Symbole & Formeln"],
  ["represent", "Darstellungen"],
  ["patterns", "Muster und Strukturen"],
])
const vocabularyGroups = [
  { field: "processCompetencyIds", vocabulary: processCompetencies, name: "Prozesskompetenzen" },
  { field: "contentDomainIds", vocabulary: contentDomains, name: "Gegenstandsbereiche" },
  { field: "educationalGoalIds", vocabulary: educationalGoals, name: "Bildungsziele" },
] as const
const referenceEntries = references.map((item) => ({
  id: item.id,
  label: item.title,
  context: `${label(subjects, item.subjectId)} · Jahrgangsstufe ${item.grade}`,
  ...(item.url ? { url: item.url } : {}),
}))
const materialEntries = resources.map((item) => ({ id: item.id, label: item.title }))
const linkGroups = [
  {
    field: "crossReferenceIds",
    name: "Querverweise",
    entries: referenceEntries,
    Icon: Link2,
    searchable: true,
  },
  { field: "resourceIds", name: "Materialien", entries: materialEntries, Icon: FileText },
] as const

type Entry = { id: ID; label: string; context?: string; url?: string }
type Group = {
  name: string
  title?: string
  entries: readonly Entry[]
  value: Selection
  Icon?: typeof Link2
  searchable?: boolean
  secondary?: boolean
}
export type Commit = <T>(write: () => T) => T

export function AreaMetadata({ value, change }: { value: StoredArea; change: Commit }) {
  const groups = groupsFor(value)
  const count = groups.reduce((sum, group) => sum + group.value.keys().length, 0)
  return (
    <details className={styles.area}>
      <summary>Verweise und Materialien{count > 0 && ` (${count})`}</summary>
      <Assignments groups={groups} change={change} maxChips={Infinity} />
    </details>
  )
}

export function CompetencyMetadata({ value, change }: { value: StoredCompetency; change: Commit }) {
  return <Assignments groups={groupsFor(value)} change={change} maxChips={3} />
}

export function PreviewMetadata({ data }: { data: Metadata | Competency }) {
  const groups = [
    ...vocabularyGroups.map(({ field, vocabulary }) => ({
      ids: field === "educationalGoalIds" ? data[field] : "description" in data ? data[field] : [],
      entries: vocabulary.entries,
      Icon: undefined,
    })),
    ...linkGroups.map(({ field, entries, Icon }) => ({ ids: data[field], entries, Icon })),
  ]
  if (!groups.some(({ ids }) => ids.length)) return null
  return (
    <ul className={`${styles.chips} ${styles.preview}`} aria-label="Zuordnungen und Verknüpfungen">
      {groups.flatMap(({ ids, entries, Icon }, groupIndex) =>
        ids.map((id) => {
          const entry: Entry | undefined = entries.find((item) => item.id === id)
          const text = entry?.label ?? `⚠ Eintrag nicht verfügbar: ${id}`
          return (
            <li key={`${groupIndex}-${id}`} className={styles.chip}>
              {Icon && <Icon size={14} aria-hidden="true" />}
              {entry?.url ? (
                <a href={entry.url}>{text}</a>
              ) : (
                <span title={text}>{compactLabel(id, text)}</span>
              )}
            </li>
          )
        }),
      )}
    </ul>
  )
}

function Assignments({
  groups,
  change,
  maxChips,
}: {
  groups: Group[]
  change: Commit
  maxChips: number
}) {
  const [picker, setPicker] = useState<{ category?: string }>()
  const add = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const active = groups.find(({ name }) => name === picker?.category)
  const secondary = groups.filter((group) => group.secondary)
  const assigned = groups.flatMap((group) => {
    const ids = group.value.keys()
    return [
      ...group.entries
        .filter(({ id }) => ids.includes(id))
        .map((entry) => ({ group, id: entry.id, entry })),
      ...ids
        .filter((id) => !group.entries.some((entry) => entry.id === id))
        .map((id) => ({ group, id, entry: undefined })),
    ]
  })
  // Keep the domain visible even if a competency has several process assignments.
  const domain = assigned.findIndex(({ group }) => group.name === "Gegenstandsbereiche")
  const shown =
    domain >= maxChips
      ? [...assigned.slice(0, maxChips - 1), ...assigned.slice(domain, domain + 1)]
      : assigned.slice(0, maxChips)
  const remaining = assigned.length - shown.length

  function close() {
    setPicker(undefined)
    if (!opener.current?.isConnected) requestAnimationFrame(() => add.current?.focus())
  }
  return (
    <div className={styles.chips} role="group" aria-label="Zuordnungen">
      {shown.map(({ group, id, entry }) => {
        const text = entry?.label ?? `⚠ Eintrag nicht verfügbar: ${id}`
        return (
          <button
            type="button"
            className={styles.chip}
            key={`${group.name}-${id}`}
            title={text}
            aria-label={`${text} · ${group.name} bearbeiten`}
            aria-haspopup="dialog"
            aria-expanded={
              picker !== undefined && opener.current?.dataset.assignment === `${group.name}-${id}`
            }
            data-assignment={`${group.name}-${id}`}
            onClick={(event) => {
              opener.current = event.currentTarget
              setPicker({ category: group.name })
            }}
          >
            {group.Icon && <group.Icon size={14} aria-hidden="true" />} {compactLabel(id, text)}
          </button>
        )
      })}
      <button
        ref={add}
        type="button"
        className={styles.add}
        aria-label="Zuordnung hinzufügen"
        aria-haspopup="dialog"
        aria-expanded={picker !== undefined && opener.current === add.current}
        onClick={(event) => {
          opener.current = event.currentTarget
          setPicker({})
        }}
      >
        <Plus size={15} aria-hidden="true" /> Zuordnung
        {remaining > 0 && <span className={styles.count}>+{remaining}</span>}
      </button>
      {picker && (
        <Dialog title={active?.title ?? active?.name ?? "Zuordnungen bearbeiten"} close={close}>
          <div className={styles.categories} role="group" aria-label="Kategorie">
            {groups.filter((group) => !group.secondary).map(categoryButton)}
          </div>
          {secondary.length > 0 && (
            <details className={styles.secondary} open={active?.secondary || undefined}>
              <summary>Weitere Kategorien</summary>
              <div className={styles.categories}>{secondary.map(categoryButton)}</div>
            </details>
          )}
          {active && <Options key={active.name} group={active} change={change} />}
          <div className={styles.footer}>
            <button type="button" onClick={close}>
              Fertig
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )

  function categoryButton({ name, Icon }: Group) {
    return (
      <button
        key={name}
        type="button"
        aria-pressed={picker?.category === name}
        onClick={() => setPicker({ category: name })}
      >
        {Icon && <Icon size={15} aria-hidden="true" />}
        {name}
      </button>
    )
  }
}

function Options({ group, change }: { group: Group; change: Commit }) {
  const [query, setQuery] = useState("")
  const ids = group.value.keys()
  const needle = query.trim().toLocaleLowerCase("de")
  const shown = group.entries.filter(({ label, context }) =>
    `${label} ${context ?? ""}`.toLocaleLowerCase("de").includes(needle),
  )
  const missing = ids.filter((id) => !group.entries.some((entry) => entry.id === id))
  const update = (id: ID) =>
    change(() =>
      updateSelection(
        group.value,
        ids,
        ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id],
      ),
    )
  return (
    <fieldset className={styles.options}>
      <legend>{group.name}</legend>
      {group.searchable && (
        <input
          type="search"
          className={styles.search}
          aria-label={`${group.name} durchsuchen`}
          placeholder="Lehrplan durchsuchen …"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      <div className={group.Icon ? styles.links : styles.choices}>
        {shown.map(({ id, label, context }) => (
          <label key={id} className={styles.option}>
            <input type="checkbox" checked={ids.includes(id)} onChange={() => update(id)} />
            <span>
              {label}
              {context && <small>{context}</small>}
            </span>
          </label>
        ))}
        {!shown.length && <p role="status">Keine Treffer.</p>}
      </div>
      {missing.map((id) => (
        <div key={id} className={styles.missing}>
          ⚠ Eintrag nicht verfügbar: {id}{" "}
          <button type="button" onClick={() => update(id)}>
            Zuordnung entfernen
          </button>
        </div>
      ))}
    </fieldset>
  )
}

function groupsFor(value: StoredArea | StoredCompetency): Group[] {
  const competency = "description" in value
  return [
    ...vocabularyGroups.flatMap(({ field, vocabulary, name }) => {
      const selection =
        field === "educationalGoalIds" ? value[field] : competency ? value[field] : undefined
      return selection
        ? [
            {
              name,
              title: vocabulary.label,
              entries: vocabulary.entries,
              value: selection,
              secondary: competency && field === "educationalGoalIds",
            },
          ]
        : []
    }),
    ...linkGroups.map(({ field, ...group }) => ({
      ...group,
      value: value[field],
      secondary: competency && field === "resourceIds",
    })),
  ]
}

export function compactLabel(id: ID, label: string) {
  return compactLabels.get(id) ?? label
}

export function label(vocabulary: Vocabulary, id: ID) {
  return vocabulary.entries.find((item) => item.id === id)?.label ?? `Fehlender Eintrag: ${id}`
}
