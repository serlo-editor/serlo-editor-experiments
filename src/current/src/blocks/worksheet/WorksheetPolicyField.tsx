import type { StoredValueOf } from "@editor/schema"
import { useId, useState } from "react"

import type { worksheetPolicy } from "./policy.ts"

import styles from "./Worksheet.module.css"

export function WorksheetPolicyField({
  policy,
}: {
  policy: StoredValueOf<typeof worksheetPolicy>
}) {
  const value = policy.snapshot()

  function setRetries(retries: number | "unlimited") {
    policy.set({ type: "practice", retries })
  }

  return (
    <div className={styles.policy}>
      <label>
        Arbeitsblattmodus
        <select
          value={value.type}
          onChange={(event) => {
            if (event.currentTarget.value === "submission") policy.set({ type: "submission" })
            else setRetries("unlimited")
          }}
        >
          <option value="practice">Selbstständig üben</option>
          <option value="submission">Zur Abgabe</option>
        </select>
      </label>
      {value.type === "practice" && (
        <>
          <label>
            Wiederholungen
            <select
              value={
                value.retries === 0
                  ? "none"
                  : value.retries === "unlimited"
                    ? "unlimited"
                    : "limited"
              }
              onChange={(event) => {
                switch (event.currentTarget.value) {
                  case "none":
                    setRetries(0)
                    break
                  case "unlimited":
                    setRetries("unlimited")
                    break
                  case "limited":
                    setRetries(1)
                    break
                }
              }}
            >
              <option value="none">Keine</option>
              <option value="unlimited">Unbegrenzt</option>
              <option value="limited">Begrenzt</option>
            </select>
          </label>
          {typeof value.retries === "number" && value.retries > 0 && (
            <RetryCount value={value.retries} onChange={setRetries} />
          )}
        </>
      )}
    </div>
  )
}

function RetryCount({ value, onChange }: { value: number; onChange(value: number): void }) {
  const [draft, setDraft] = useState<string>()
  const hint = useId()

  return (
    <div>
      <label>
        Anzahl der Wiederholungen
        <input
          type="number"
          required
          min={1}
          max={Number.MAX_SAFE_INTEGER}
          step={1}
          value={draft ?? value}
          aria-invalid={draft !== undefined}
          aria-describedby={draft === undefined ? undefined : hint}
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
      </label>
      {draft !== undefined && (
        <small id={hint} role="status">
          Gib eine gültige ganze Zahl ab 1 ein.
        </small>
      )}
    </div>
  )
}
