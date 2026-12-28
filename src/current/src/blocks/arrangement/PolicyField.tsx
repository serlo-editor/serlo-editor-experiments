import type { StoredValueOf } from "@editor/schema"
import { ChevronDown } from "lucide-react"
import { useId, useState } from "react"

import type { arrangementPolicy } from "./policy.ts"

import styles from "./PolicyField.module.css"

export function PolicyField({ policy }: { policy: StoredValueOf<typeof arrangementPolicy> }) {
  const [lastLimit, setLastLimit] = useState(1)
  const value = policy.snapshot()
  const limit =
    value.type === "practice" && typeof value.retries === "number" ? value.retries : undefined
  const mode =
    value.type === "submission" ? "submission" : limit === undefined ? "unlimited" : "limited"

  return (
    <details className={styles.settings}>
      <summary>Aufgabeneinstellungen</summary>
      <div className={styles.policy}>
        <label>
          <span className={styles.fieldLabel}>Bearbeitungsmodus</span>
          <span className={styles.select}>
            <select
              value={mode}
              onChange={(event) => {
                if (limit !== undefined && limit > 0) setLastLimit(limit)
                switch (event.currentTarget.value) {
                  case "submission":
                    policy.set({ type: "submission" })
                    break
                  case "unlimited":
                    policy.set({ type: "practice", retries: "unlimited" })
                    break
                  case "limited":
                    policy.set({ type: "practice", retries: lastLimit })
                    break
                }
              }}
            >
              <option value="unlimited">Üben ohne Limit</option>
              <option value="limited">Üben mit Limit</option>
              <option value="submission">Zur Abgabe</option>
            </select>
            <ChevronDown aria-hidden="true" size={16} />
          </span>
        </label>
        {limit !== undefined && (
          <RetryCount
            value={limit}
            onChange={(retries) => policy.set({ type: "practice", retries })}
          />
        )}
      </div>
    </details>
  )
}

function RetryCount({ value, onChange }: { value: number; onChange(value: number): void }) {
  const [draft, setDraft] = useState<string>()
  const hint = useId()
  const invalid = draft !== undefined || value === 0

  return (
    <>
      <label className={styles.retries}>
        <input
          type="number"
          required
          min={1}
          max={Number.MAX_SAFE_INTEGER}
          step={1}
          value={draft ?? value}
          aria-invalid={invalid}
          aria-describedby={invalid ? hint : undefined}
          onChange={(event) => {
            const input = event.currentTarget
            if (input.validity.valid) {
              onChange(input.valueAsNumber)
              setDraft(undefined)
            } else {
              setDraft(input.value)
            }
          }}
          onBlur={() => setDraft(undefined)}
        />
        <span>Wiederholungen</span>
      </label>
      {invalid && (
        <small id={hint} role="status">
          Gib eine gültige ganze Zahl ab 1 ein.
        </small>
      )}
    </>
  )
}
