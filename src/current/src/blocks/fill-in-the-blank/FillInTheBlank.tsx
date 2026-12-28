import { EditorMode } from "@editor/editor"
import { readGaps } from "@editor/rich-text/gaps"
import { exercise, record, string, type StoredValueOf } from "@editor/schema"
import { isSameValue } from "@editor/utils"
import { useId, useMemo } from "react"

import {
  ExerciseReview,
  exerciseComment,
} from "../shared-components/exercise-comment/ExerciseComment.tsx"
import { gapDocument, gapText } from "../shared-components/rich-text-field/definition.ts"
import { GapOverlay } from "../shared-components/rich-text-field/GapOverlay.tsx"
import { RichTextField } from "../shared-components/rich-text-field/RichTextField.tsx"
import { RichTextWithGaps } from "../shared-components/rich-text-field/RichTextWithGaps.tsx"

import styles from "./FillInTheBlank.module.css"

export const FillInTheBlank = exercise({
  unit: { type: "fill-in-the-blank", fields: { content: gapText } },
  answer: { fields: { values: record(string()) } },
  feedback: { fields: { comment: exerciseComment } },
  hasAnswer: ({ content }, { values }) =>
    readGaps(gapDocument(content)).some(({ id }) => answerFor(values, id).trim() !== ""),
  prepareEvaluation:
    ({ content }, { values }) =>
    () => {
      const gaps = readGaps(gapDocument(content))
      const results = new Map<string, GapResult>(
        gaps.map(({ id, solution, alternatives, acceptsSameValue }) => {
          const answer = normalize(answerFor(values, id))
          const correct = [solution, ...alternatives].some(
            (text) => normalize(text) === answer || (acceptsSameValue && isSameValue(text, answer)),
          )
          return [id, answer === "" ? "Fehlt" : correct ? "Richtig" : "Falsch"]
        }),
      )
      return { correct: [...results.values()].every((result) => result === "Richtig"), results }
    },
  render({ mode, unit, answer, feedback, automaticFeedback, setAnswer, setFeedback }) {
    if (mode === EditorMode.EditingContent) return <Authoring content={unit.content} />

    return (
      <ExerciseReview
        exerciseId={unit.id}
        comment={feedback?.comment}
        start={setFeedback && (() => setFeedback({ comment: exerciseComment.defaultValue() }))}
      >
        <Learner
          content={unit.content}
          values={answer?.values}
          automaticFeedback={automaticFeedback}
          onChange={setAnswer && ((values) => setAnswer({ values }))}
        />
      </ExerciseReview>
    )
  },
})

function Authoring({ content }: { content: StoredValueOf<typeof gapText> }) {
  const title = useId()
  return (
    <section aria-labelledby={title}>
      <span className={styles.authoringBadge} id={title}>
        Lückentext
        <span
          className={styles.badgeHelp}
          role="img"
          aria-label="Markiere Wörter als Lücken mit der Lücken-Funktion."
          title="Markiere Wörter als Lücken mit der Lücken-Funktion."
        >
          ?
        </span>
      </span>
      <div className={styles.authoringField}>
        <RichTextField value={content} mode="edit" label="Lückentext bearbeiten">
          <GapOverlay />
        </RichTextField>
      </div>
    </section>
  )
}

type Values = Readonly<Record<string, string>>
type GapResult = "Richtig" | "Falsch" | "Fehlt"

function Learner({
  content,
  values,
  automaticFeedback,
  onChange,
}: {
  content: StoredValueOf<typeof gapText>
  values: Values | undefined
  automaticFeedback: { correct: boolean; results: ReadonlyMap<string, GapResult> } | undefined
  onChange: ((values: Values) => void) | undefined
}) {
  const title = useId()
  const doc = content.getEditor().state.doc
  const gaps = useMemo(() => readGaps(doc), [doc])

  return (
    <section aria-labelledby={title}>
      <span className={styles.badge} id={title}>
        Lückentext
        <span
          className={styles.badgeHelp}
          role="img"
          aria-label="Tippe die richtigen Antworten in die Lücken."
          title="Tippe die richtigen Antworten in die Lücken."
        >
          ?
        </span>
      </span>
      <p className={styles.instructions}>Tippe die richtigen Antworten in die Lücken</p>
      <div>
        <RichTextWithGaps
          doc={doc}
          gaps={gaps}
          renderGap={(id, index) => {
            const result = automaticFeedback?.results.get(id)
            const description = `${title}-result-${index}`
            return (
              <span className={styles.gap} data-result={result}>
                <input
                  type="text"
                  aria-label={`Lücke ${index + 1}`}
                  aria-describedby={result ? description : undefined}
                  autoComplete="off"
                  readOnly={!onChange}
                  value={answerFor(values, id)}
                  onChange={(event) => {
                    const value = event.currentTarget.value
                    onChange?.(
                      Object.fromEntries(
                        gaps.map((gap) => [
                          gap.id,
                          gap.id === id ? value : answerFor(values, gap.id),
                        ]),
                      ),
                    )
                  }}
                />
                {result && (
                  <small id={description} hidden>
                    {result}
                  </small>
                )}
              </span>
            )
          }}
        />
      </div>
      <p role="status" className={styles.result}>
        {automaticFeedback &&
          (automaticFeedback.correct
            ? "🥳 Genau richtig!"
            : "🐸 Das stimmt leider noch nicht ganz.")}
      </p>
    </section>
  )
}

function answerFor(values: Values | undefined, id: string): string {
  return values && Object.hasOwn(values, id) ? (values[id] ?? "") : ""
}

function normalize(text: string): string {
  return text.trim().replace(/\s+/gu, " ").toLowerCase()
}
