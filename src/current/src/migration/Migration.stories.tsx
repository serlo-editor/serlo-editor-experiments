import { EditorMode } from "@editor/editor"
import { validate } from "@editor/schema"
import { createEditorStory } from "@editor/test-utils/editor-story"
import { isObject } from "@editor/utils"
import { useState, type ComponentType, type SubmitEvent } from "react"

import { arrangementAnswers, arrangementFeedbacks } from "../blocks/arrangement/responses.ts"
import { Worksheet } from "../blocks/worksheet/Worksheet.tsx"
import { migrate, type Migration } from "./migrate.ts"

import styles from "./Migration.module.css"

const contentUrl = "https://raw.githubusercontent.com/elbotho/serlo-content/main/content/entities"

type Result =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "loaded"
      id: string
      title: string
      losses: Migration["losses"]
      Preview: ComponentType
    }

export const title = "serlo.org Content"

export function Default() {
  const [result, setResult] = useState<Result>()

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const id = String(new FormData(event.currentTarget).get("id")).trim()
    setResult({ status: "loading" })
    try {
      setResult(await load(id))
    } catch (error) {
      setResult({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      })
    }
  }

  return (
    <>
      <div className={styles.controls}>
        <form className={styles.form} onSubmit={submit}>
          <label>
            Serlo ID
            <input
              name="id"
              defaultValue="142464"
              inputMode="numeric"
              pattern="\s*\d+\s*"
              title="A number, e.g. 142464"
              required
            />
          </label>
          <button type="submit" disabled={result?.status === "loading"}>
            Migrate
          </button>
        </form>
        <div role="status">
          {result?.status === "loading" && "Loading…"}
          {result?.status === "loaded" && (
            <>
              <b>{result.title}</b>{" "}
              <a href={`https://serlo.org/${result.id}`} target="_blank" rel="noreferrer">
                Original
              </a>
            </>
          )}
        </div>
        {result?.status === "error" && (
          <p role="alert" className={styles.error}>
            {result.message}
          </p>
        )}
        {result?.status === "loaded" && (
          <details>
            <summary>Losses ({result.losses.length})</summary>
            <ul className={styles.losses}>
              {result.losses.map(({ path, message }, index) => (
                <li key={index}>
                  {message} <code>{path}</code>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      {result?.status === "loaded" && (
        <div className={styles.serlo}>
          <result.Preview />
        </div>
      )}
    </>
  )
}

async function load(id: string): Promise<Result> {
  const response = await fetch(`${contentUrl}/${id}.json`)
  if (response.status === 404) throw new Error(`The repository has no content with ID ${id}.`)
  if (!response.ok) throw new Error(`GitHub responded with status ${response.status}.`)
  const entity: unknown = await response.json()
  if (!isObject(entity) || typeof entity.content !== "string") {
    throw new Error("The file has no editor content.")
  }

  const { worksheet, losses } = migrate(JSON.parse(entity.content))
  const issues = validate(Worksheet, worksheet)
  if (issues.length > 0) {
    const list = issues.map(({ path, message }) => `${path}: ${message}`).join(" ")
    throw new Error(`The migrated worksheet is invalid. ${list}`)
  }
  const Preview = createEditorStory({
    schema: Worksheet,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    mode: EditorMode.Answering,
    initialSnapshot: { content: worksheet, answers: {}, feedbacks: {}, attempts: {} },
  })
  return { status: "loaded", id, title: String(entity.title || id), losses, Preview }
}
