import { Search, X } from "lucide-react"
import { useEffect, useId, useState, type ReactNode } from "react"

import type { ID, Vocabulary } from "./model.ts"

import styles from "./Pickers.module.css"

interface SelectionProps {
  value: ID[]
  onChange: (value: ID[]) => void
}

interface VocabularyPickerProps extends SelectionProps {
  vocabulary: Vocabulary
  multiple: boolean
  searchable?: boolean
}

interface ReferencePickerProps<T extends { id: ID; title: string }> extends SelectionProps {
  search: (query: string, filters: Record<string, unknown>) => Promise<T[]>
  resolve: (ids: ID[]) => Promise<T[]>
  label: string
  filters: Vocabulary[]
  describe: (item: T) => ReactNode
}

export function VocabularyPicker({
  vocabulary,
  value,
  onChange,
  multiple,
  searchable,
}: VocabularyPickerProps) {
  const [query, setQuery] = useState("")
  const group = useId()
  const shown = vocabulary.entries.filter((entry) => matches(query, entry.label, entry.description))
  return (
    <fieldset className={styles.picker}>
      <legend>{vocabulary.label}</legend>
      <Selected
        value={value}
        onChange={onChange}
        labelFor={(id) => vocabulary.entries.find((item) => item.id === id)?.label}
      />
      {searchable && (
        <SearchInput label={`${vocabulary.label} durchsuchen`} value={query} onChange={setQuery} />
      )}
      <div className={styles.options}>
        {shown.map(({ id, label, description }) => (
          <label key={id} className={styles.option}>
            <input
              type={multiple ? "checkbox" : "radio"}
              name={multiple ? undefined : group}
              checked={value.includes(id)}
              onChange={() => onChange(multiple ? toggle(value, id) : [id])}
            />
            <span>
              {label}
              {description && <small>{description}</small>}
            </span>
          </label>
        ))}
        {!shown.length && <p role="status">Keine passenden Einträge.</p>}
      </div>
    </fieldset>
  )
}

export function ReferencePicker<T extends { id: ID; title: string }>({
  value,
  search,
  resolve,
  onChange,
  label,
  filters,
  describe,
}: ReferencePickerProps<T>) {
  const [query, setQuery] = useState("")
  const [selectedFilters, setFilters] = useState<Record<string, string>>({})
  const [results, setResults] = useState<{ items: T[] } | { error: true }>()
  const [selected, setSelected] = useState<T[]>()
  useEffect(() => {
    let active = true
    search(query, selectedFilters).then(
      (items) => {
        if (active) setResults({ items })
      },
      () => {
        if (active) setResults({ error: true })
      },
    )
    return () => {
      active = false
    }
  }, [search, query, selectedFilters])
  useEffect(() => {
    let active = true
    resolve(value).then(
      (items) => {
        if (active) setSelected(items)
      },
      () => {
        if (active) setSelected([])
      },
    )
    return () => {
      active = false
    }
  }, [resolve, value])

  return (
    <fieldset className={styles.picker}>
      <legend>{label}</legend>
      <Selected
        value={value}
        onChange={onChange}
        labelFor={(id) =>
          selected?.find((item) => item.id === id)?.title ?? (selected ? undefined : id)
        }
      />
      <SearchInput label={`${label} durchsuchen`} value={query} onChange={setQuery} />
      <div className={styles.filters}>
        {filters.map((filter) => (
          <label key={filter.id}>
            {filter.label}
            <select
              value={selectedFilters[filter.id] ?? ""}
              onChange={(event) =>
                setFilters({ ...selectedFilters, [filter.id]: event.target.value })
              }
            >
              <option value="">Alle</option>
              {filter.entries.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className={styles.options} aria-busy={!results}>
        {!results ? (
          <p role="status">Suche läuft …</p>
        ) : "error" in results ? (
          <p role="status">Suche fehlgeschlagen.</p>
        ) : !results.items.length ? (
          <p role="status">Keine Treffer.</p>
        ) : (
          results.items.map((item) => (
            <label key={item.id} className={styles.option}>
              <input
                type="checkbox"
                checked={value.includes(item.id)}
                onChange={() => onChange(toggle(value, item.id))}
              />
              <span>
                {item.title}
                <small>{describe(item)}</small>
              </span>
            </label>
          ))
        )}
      </div>
    </fieldset>
  )
}

export function Chip({ children, missing = false }: { children: ReactNode; missing?: boolean }) {
  return <span className={missing ? styles.missing : styles.chip}>{children}</span>
}

export function matches(query: string, ...text: (string | undefined)[]) {
  return text.join(" ").toLocaleLowerCase("de").includes(query.trim().toLocaleLowerCase("de"))
}

function Selected({
  value,
  onChange,
  labelFor,
}: SelectionProps & { labelFor: (id: ID) => string | undefined }) {
  if (!value.length) return null
  return (
    <div className={styles.selected} aria-label="Ausgewählte Einträge">
      {value.map((id) => {
        const resolved = labelFor(id)
        const label = resolved ?? `Fehlender Eintrag: ${id}`
        return (
          <Chip key={id} missing={!resolved}>
            {label}
            <button
              type="button"
              title={`${label} entfernen`}
              aria-label={`${label} entfernen`}
              onClick={() => onChange(value.filter((current) => current !== id))}
            >
              <X size={14} />
            </button>
          </Chip>
        )
      })}
    </div>
  )
}

function SearchInput({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <label className={styles.search}>
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        placeholder={label}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

function toggle(value: ID[], id: ID) {
  return value.includes(id) ? value.filter((current) => current !== id) : [...value, id]
}
