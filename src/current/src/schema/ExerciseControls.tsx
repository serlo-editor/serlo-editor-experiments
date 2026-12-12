import { EditorMode } from "@editor/editor"
import { CheckCheck, RotateCcw } from "lucide-react"
import { useId, useRef } from "react"

import type { ExerciseInteraction } from "./exercise.tsx"
import { resolveInteraction, type Interaction } from "./interaction.ts"
import type { StoredCell } from "./primitives.ts"

import styles from "./ExerciseControls.module.css"

export function ExerciseControls({
  mode,
  interaction,
  actions,
  evaluation,
  comment,
  automatic,
}: {
  mode: EditorMode
  interaction: ExerciseInteraction
  actions: {
    canEvaluate(): boolean
    evaluate(correct?: boolean): boolean
    comment(text: string): boolean
  }
  evaluation: { correct: boolean } | null | undefined
  comment: string
  automatic: boolean
}) {
  const bar = useRef<HTMLDivElement>(null)
  const answering = mode === EditorMode.Answering
  const review = mode === EditorMode.GivingFeedback
  const { attemptsRemaining: remaining, showCheckButton, canRetry } = interaction
  const evaluate = actions.canEvaluate()
  if (!review && !evaluation && !comment && remaining === null) return null

  function act(action: () => boolean) {
    if (action())
      requestAnimationFrame(() => {
        const target =
          bar.current?.querySelector<HTMLElement>("[role=status], button:enabled") ?? bar.current
        target?.focus({ preventScroll: true })
      })
  }

  return (
    <div
      ref={bar}
      className={styles.bar}
      tabIndex={-1}
      data-action-bar={answering || undefined}
      data-correct={evaluation?.correct}
    >
      {evaluation && (
        <strong role="status" tabIndex={-1}>
          {evaluation.correct ? "Genau richtig!" : "Das stimmt leider noch nicht ganz."}
        </strong>
      )}
      {remaining !== null && (
        <span className={styles.hint}>
          {remaining === "unlimited"
            ? "Unbegrenzte Versuche"
            : remaining === 1
              ? "1 Versuch übrig"
              : `${remaining} Versuche übrig`}
        </span>
      )}
      {showCheckButton && (
        <button
          className={styles.primary}
          type="button"
          disabled={!interaction.canCheck}
          onClick={() => act(interaction.check)}
        >
          <CheckCheck size={20} aria-hidden />
          Überprüfen
        </button>
      )}
      {canRetry && (
        <button className={styles.primary} type="button" onClick={() => act(interaction.retry)}>
          <RotateCcw size={20} aria-hidden />
          Nochmal probieren
        </button>
      )}
      {evaluate && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primary}
            onClick={() => act(() => actions.evaluate(true))}
          >
            Richtig
          </button>
          <button
            type="button"
            className={styles.primary}
            onClick={() => act(() => actions.evaluate(false))}
          >
            Falsch
          </button>
          {automatic && (
            <button
              type="button"
              className={styles.primary}
              onClick={() => act(() => actions.evaluate())}
            >
              Automatisch bewerten
            </button>
          )}
        </div>
      )}
      {review ? (
        <label className={styles.field}>
          Kommentar
          <textarea
            value={comment}
            onChange={(event) => actions.comment(event.currentTarget.value)}
          />
        </label>
      ) : (
        comment && (
          <div className={styles.comment}>
            <strong>Kommentar: </strong>
            {comment}
          </div>
        )
      )}
    </div>
  )
}

export function ExerciseSettings({
  override,
  automatic,
  defaults,
}: {
  override: StoredCell<Interaction | null>
  automatic: boolean
  defaults: Interaction
}) {
  const name = useId()
  const inherited = resolveInteraction(defaults, null, automatic)
  const effective = resolveInteraction(defaults, override.get(), automatic)
  const custom = override.get() !== null
  return (
    <details className={styles.settings}>
      <summary>
        Interaktion · {describe(effective)}
        {!custom && " (Arbeitsblatt)"}
      </summary>
      <label>
        <input type="radio" name={name} checked={!custom} onChange={() => override.set(null)} />
        Arbeitsblatt übernehmen: {describe(inherited)}
      </label>
      <label>
        <input type="radio" name={name} checked={custom} onChange={() => override.set(inherited)} />
        Diese Aufgabe anpassen
      </label>
      {custom && (
        <InteractionSettings value={effective} automatic={automatic} onChange={override.set} />
      )}
    </details>
  )
}

const labels = {
  individual: "Einzeln überprüfen",
  collective: "Gemeinsam überprüfen",
  "teacher-feedback": "Feedback von der Lehrkraft",
  "collect-only": "Antworten ohne Prüfung sammeln",
}

export function InteractionSettings({
  value,
  automatic = true,
  onChange,
}: {
  value: Interaction
  automatic?: boolean
  onChange: (value: Interaction) => void
}) {
  const attempts = "maxAttempts" in value ? value.maxAttempts : "unlimited"
  return (
    <div className={styles.settings}>
      <label className={styles.field}>
        Wie erhalten Lernende Feedback?
        <select
          value={value.type}
          onChange={(event) => {
            const type = event.currentTarget.value
            if (type === "individual" || type === "collective")
              onChange({ type, maxAttempts: attempts })
            if (type === "teacher-feedback" || type === "collect-only") onChange({ type })
          }}
        >
          {Object.entries(labels).map(([type, label]) =>
            !automatic && (type === "individual" || type === "collective") ? null : (
              <option key={type} value={type}>
                {label}
              </option>
            ),
          )}
        </select>
      </label>
      {"maxAttempts" in value && (
        <div className={styles.actions}>
          <label className={styles.field}>
            Erlaubte Versuche
            <select
              value={attempts === 1 ? "once" : attempts === "unlimited" ? attempts : "limited"}
              onChange={(event) => {
                const limit = event.currentTarget.value
                onChange({
                  type: value.type,
                  maxAttempts: limit === "once" ? 1 : limit === "limited" ? 2 : "unlimited",
                })
              }}
            >
              <option value="once">Einmal</option>
              <option value="limited">Mehrmals</option>
              <option value="unlimited">Unbegrenzt</option>
            </select>
          </label>
          {typeof attempts === "number" && attempts > 1 && (
            <label className={styles.field}>
              Anzahl
              <input
                type="number"
                min={2}
                defaultValue={attempts}
                key={attempts}
                onBlur={(event) => {
                  const count = event.currentTarget.valueAsNumber
                  if (Number.isSafeInteger(count) && count >= 2)
                    onChange({ type: value.type, maxAttempts: count })
                  else event.currentTarget.value = String(attempts)
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur()
                }}
              />
            </label>
          )}
        </div>
      )}
    </div>
  )
}

function describe(value: Interaction) {
  const label = labels[value.type]
  if (!("maxAttempts" in value)) return label
  const limit = value.maxAttempts
  return `${label} · ${limit === 1 ? "1 Versuch" : limit === "unlimited" ? "unbegrenzt" : `${limit} Versuche`}`
}
