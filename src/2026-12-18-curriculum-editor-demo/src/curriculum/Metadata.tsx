import { Tags } from "lucide-react"
import { useState, type ReactNode } from "react"

import {
  contentDomains,
  educationalGoals,
  grades,
  materialFlags,
  materialTypes,
  processCompetencies,
  references,
  resources,
  schoolTypes,
  subjects,
} from "./catalog.ts"
import {
  updateSelection,
  type Selection,
  type StoredArea,
  type StoredCompetency,
} from "./document.ts"
import type {
  Competency,
  CurriculumReference,
  ID,
  Metadata,
  Resource,
  Vocabulary,
} from "./model.ts"
import { Chip, matches, ReferencePicker, VocabularyPicker } from "./Pickers.tsx"

import styles from "./Metadata.module.css"

const areaVocabularies = [{ field: "educationalGoalIds", vocabulary: educationalGoals }] as const
const competencyVocabularies = [
  { field: "processCompetencyIds", vocabulary: processCompetencies },
  { field: "contentDomainIds", vocabulary: contentDomains },
  ...areaVocabularies,
] as const

export function AreaMetadata({ value, change }: { value: StoredArea; change: Commit }) {
  const missing = new Set([
    ...value.crossReferenceIds.keys().filter((id) => !references.some((item) => item.id === id)),
    ...value.educationalGoalIds
      .keys()
      .filter((id) => !educationalGoals.entries.some((item) => item.id === id)),
    ...value.resourceIds.keys().filter((id) => !resources.some((item) => item.id === id)),
  ])
  return (
    <div className={styles.groups}>
      {missing.size > 0 && (
        <div className={styles.chips}>
          {[...missing].map((id) => (
            <Missing key={id} id={id} />
          ))}
        </div>
      )}
      <Disclosure title="Querverweise" count={value.crossReferenceIds.keys().length}>
        <ReferenceFields value={value.crossReferenceIds} change={change} />
      </Disclosure>
      <Disclosure
        title="Übergreifende Bildungsziele"
        count={value.educationalGoalIds.keys().length}
      >
        <VocabularyField
          vocabulary={educationalGoals}
          value={value.educationalGoalIds}
          change={change}
        />
      </Disclosure>
      <Disclosure title="Servicematerialien" count={value.resourceIds.keys().length}>
        <ResourceFields value={value.resourceIds} change={change} />
      </Disclosure>
    </div>
  )
}

export function CompetencyMetadata({ value, change }: { value: StoredCompetency; change: Commit }) {
  return (
    <>
      <div className={styles.chips} aria-label="Zuordnungen">
        {competencyVocabularies.map(({ field, vocabulary }) => (
          <Labels key={field} ids={value[field].keys()} entries={vocabulary.entries} />
        ))}
        <Labels ids={value.crossReferenceIds.keys()} entries={referenceLabels} />
        <Labels ids={value.resourceIds.keys()} entries={resourceLabels} />
      </div>
      <Disclosure title="Metadaten bearbeiten" icon={<Tags size={16} aria-hidden="true" />}>
        <div className={styles.groups}>
          {competencyVocabularies.map(({ field, vocabulary }) => (
            <VocabularyField
              key={field}
              vocabulary={vocabulary}
              value={value[field]}
              change={change}
            />
          ))}
          <ReferenceFields value={value.crossReferenceIds} change={change} />
          <ResourceFields value={value.resourceIds} change={change} />
        </div>
      </Disclosure>
    </>
  )
}

export function PreviewMetadata({ data }: { data: Metadata | Competency }) {
  const vocabularies =
    "description" in data
      ? competencyVocabularies.map(({ field, vocabulary }) => ({ ids: data[field], vocabulary }))
      : areaVocabularies.map(({ field, vocabulary }) => ({ ids: data[field], vocabulary }))
  const assigned = vocabularies.filter(({ ids }) => ids.length)
  if (!assigned.length && !data.crossReferenceIds.length && !data.resourceIds.length) return null
  return (
    <Disclosure title="Zuordnungen und Materialien">
      <div className={styles.groups}>
        {assigned.map(({ ids, vocabulary }) => (
          <div key={vocabulary.id}>
            <strong>{vocabulary.label}</strong>
            <div className={styles.chips}>
              <Labels ids={ids} entries={vocabulary.entries} />
            </div>
          </div>
        ))}
        {data.crossReferenceIds.length > 0 && (
          <div>
            <strong>Querverweise</strong>
            <ul>
              {data.crossReferenceIds.map((id) => {
                const item = references.find((entry) => entry.id === id)
                return (
                  <li key={id}>
                    {item ? (
                      <>
                        {item.url ? <a href={item.url}>{item.title}</a> : item.title} ·{" "}
                        {referenceContext(item)}
                      </>
                    ) : (
                      <Missing id={id} />
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {data.resourceIds.length > 0 && (
          <div>
            <strong>Servicematerialien</strong>
            <ul>
              {data.resourceIds.map((id) => {
                const item = resources.find((entry) => entry.id === id)
                return (
                  <li key={id}>
                    {item ? (
                      <>
                        {item.title} · {resourceContext(item)}
                        {item.description && <div>{item.description}</div>}
                        {item.attachments.map(({ title, url }) => (
                          <div key={url}>
                            <a href={url}>{title}</a>
                          </div>
                        ))}
                      </>
                    ) : (
                      <Missing id={id} />
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </Disclosure>
  )
}

export type Commit = (write: () => void) => void

function Disclosure({
  title,
  icon,
  count,
  children,
}: {
  title: string
  icon?: ReactNode
  count?: number
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <details className={styles.disclosure} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        {icon}
        {title}
        {count ? <span className={styles.count}>{count}</span> : null}
      </summary>
      {open && <div className={styles.body}>{children}</div>}
    </details>
  )
}

function VocabularyField({
  value,
  vocabulary,
  change,
}: {
  value: Selection
  vocabulary: Vocabulary
  change: Commit
}) {
  return (
    <VocabularyPicker
      vocabulary={vocabulary}
      {...selectionProps(value, change)}
      multiple
      searchable={vocabulary.entries.length > 8}
    />
  )
}

function ReferenceFields({ value, change }: { value: Selection; change: Commit }) {
  return (
    <ReferencePicker
      label="Querverweise"
      {...selectionProps(value, change)}
      filters={referenceFilters}
      search={searchReferences}
      resolve={resolveReferences}
      describe={referenceContext}
    />
  )
}

function ResourceFields({ value, change }: { value: Selection; change: Commit }) {
  return (
    <ReferencePicker
      label="Servicematerialien"
      {...selectionProps(value, change)}
      filters={resourceFilters}
      search={searchResources}
      resolve={resolveResources}
      describe={(item) => `${resourceContext(item)} · ${item.description ?? "Mock"}`}
    />
  )
}

function selectionProps(store: Selection, change: Commit) {
  const value = store.keys().sort()
  return { value, onChange: (next: ID[]) => change(() => updateSelection(store, value, next)) }
}

function Labels({ ids, entries }: { ids: ID[]; entries: { id: ID; label: string }[] }) {
  return ids.map((id) => {
    const entry = entries.find((item) => item.id === id)
    return entry ? <Chip key={id}>{entry.label}</Chip> : <Missing key={id} id={id} />
  })
}

function Missing({ id }: { id: ID }) {
  return <Chip missing>Fehlender Eintrag: {id}</Chip>
}

const referenceLabels = references.map(({ id, title }) => ({ id, label: title }))
const resourceLabels = resources.map(({ id, title }) => ({ id, label: title }))
const referenceFilters = [schoolTypes, grades, subjects]
const resourceFilters = [materialTypes, materialFlags]

function searchReferences(query: string, filter: Record<string, unknown>) {
  return Promise.resolve(
    references.filter(
      (item) =>
        (!filter.subjectId || filter.subjectId === item.subjectId) &&
        (!filter.schoolTypeId || filter.schoolTypeId === item.schoolTypeId) &&
        (!filter.grade || filter.grade === String(item.grade)) &&
        matches(query, item.title, referenceContext(item)),
    ),
  )
}

function searchResources(query: string, filter: Record<string, unknown>) {
  return Promise.resolve(
    resources.filter(
      (item) =>
        (!filter.typeId || filter.typeId === item.typeId) &&
        (!filter.flagId || item.flagIds.some((id) => id === filter.flagId)) &&
        matches(query, item.title, item.description, resourceContext(item)),
    ),
  )
}

function resolveReferences(ids: ID[]) {
  return Promise.resolve(references.filter(({ id }) => ids.includes(id)))
}
function resolveResources(ids: ID[]) {
  return Promise.resolve(resources.filter(({ id }) => ids.includes(id)))
}

function referenceContext(item: CurriculumReference) {
  return `${item.code} · ${label(subjects, item.subjectId)} · ${label(schoolTypes, item.schoolTypeId)} · Jahrgang ${item.grade} · Mock`
}

function resourceContext(item: Resource) {
  return [
    label(materialTypes, item.typeId),
    ...item.flagIds.map((id) => label(materialFlags, id)),
  ].join(" · ")
}

export function label(vocabulary: Vocabulary, id: ID) {
  return vocabulary.entries.find((item) => item.id === id)?.label ?? `Fehlender Eintrag: ${id}`
}
