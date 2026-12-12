import { Editor, EditorMode, useEditor } from "@editor/editor"
import {
  array,
  block,
  BlockView,
  boolean,
  defaultInteraction,
  discriminatedUnion,
  record,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { InteractionSettings } from "@editor/schema/ExerciseControls"
import type { DocumentStore, NodeRefs } from "@editor/store"
import { CheckCheck, Copy, Plus, Send, Trash2 } from "lucide-react"

import { MultipleChoice, SingleChoice } from "../exercises/Choice.tsx"
import { FillInTheGaps } from "../exercises/FillInTheGaps.tsx"
import { OpenResponse } from "../exercises/OpenResponse.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"

import styles from "./Worksheet.module.css"

const child = discriminatedUnion([
  RichTextBlock,
  SingleChoice,
  MultipleChoice,
  FillInTheGaps,
  OpenResponse,
])
const answersSchema = record(
  discriminatedUnion([
    SingleChoice.answer,
    MultipleChoice.answer,
    FillInTheGaps.answer,
    OpenResponse.answer,
  ]),
)
const feedbacksSchema = record(
  discriminatedUnion([
    SingleChoice.feedback,
    MultipleChoice.feedback,
    FillInTheGaps.feedback,
    OpenResponse.feedback,
  ]),
)
const catalog = [
  { schema: RichTextBlock, label: "Text" },
  { schema: SingleChoice, label: "Single Choice" },
  { schema: MultipleChoice, label: "Multiple Choice" },
  { schema: FillInTheGaps, label: "Lückentext" },
  { schema: OpenResponse, label: "Freitext" },
]
const fields = {
  defaultInteraction,
  submission: boolean(),
  children: array(child, { defaultLength: 0 }),
}

export const Worksheet = block({
  type: "worksheet",
  fields,
  render: function WorksheetView({ value }) {
    const editor = useEditor()
    const editing = editor.mode === EditorMode.EditingContent
    const answering = editor.mode === EditorMode.Answering
    const children = value.children.children()
    const collective = answering ? collectiveExercises(editor, value) : []
    const submit = answering && value.submission.get() && editor.requestSubmission
    const footer = !!collective.length || !!submit
    return (
      <article className={styles.sheet} data-editing={editing} data-footer={footer}>
        {editing && (
          <header className={styles.settings}>
            <h2>Arbeitsblatt</h2>
            <InteractionSettings
              value={value.defaultInteraction.get()}
              onChange={value.defaultInteraction.set}
            />
            <label>
              <input
                type="checkbox"
                checked={value.submission.get()}
                onChange={(event) => value.submission.set(event.currentTarget.checked)}
              />{" "}
              Abgabe des Arbeitsblatts anbieten
            </label>
          </header>
        )}
        {children.map((item, index) => (
          <section key={item.id} data-id={item.id} className={styles.item}>
            <BlockView value={item} />
            {editing && (
              <div className={styles.tools}>
                <button
                  type="button"
                  onClick={() => value.children.insert(index + 1, copyBlock(item.snapshot()))}
                >
                  <Copy size={16} aria-hidden />
                  Duplizieren
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Block löschen?")) value.children.remove(index)
                  }}
                >
                  <Trash2 size={16} aria-hidden />
                  Löschen
                </button>
              </div>
            )}
          </section>
        ))}
        {editing && (
          <div className={styles.tools}>
            {catalog.map(({ schema, label }) => (
              <button
                key={schema.type}
                type="button"
                onClick={() => value.children.insert(value.children.length, schema.defaultValue())}
              >
                <Plus size={16} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        )}
        {footer && (
          <footer className={styles.footer}>
            {!!collective.length && (
              <button
                className={styles.primary}
                type="button"
                disabled={!collective.some((actions) => actions.canCheck("collective"))}
                onClick={() => checkWorksheet(editor, value)}
              >
                <CheckCheck size={20} aria-hidden />
                Gemeinsam überprüfen
              </button>
            )}
            {submit && (
              <button className={styles.primary} type="button" onClick={submit}>
                <Send size={20} aria-hidden />
                Arbeitsblatt abgeben
              </button>
            )}
          </footer>
        )}
      </article>
    )
  },
})

export type WorksheetContent = SnapshotOf<typeof Worksheet>
export type LearnerData = {
  answers: SnapshotOf<typeof answersSchema>
  feedbacks: SnapshotOf<typeof feedbacksSchema>
  attempts: Readonly<Record<string, number>>
}

export function createWorksheetEditor<Refs extends NodeRefs = NodeRefs>({
  content = Worksheet.defaultValue(),
  mode = EditorMode.EditingContent,
  answers = {},
  feedbacks = {},
  attempts = {},
  onSubmit,
  store,
}: Partial<LearnerData> & {
  content?: WorksheetContent
  mode?: EditorMode
  onSubmit?: (data: LearnerData) => void
  store?: DocumentStore<Refs>
} = {}) {
  const editor = new Editor({
    mode,
    schema: Worksheet,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers, feedbacks, attempts },
    defaultInteraction: (worksheet) => worksheet.defaultInteraction.get(),
    ...(store && { store }),
    ...(onSubmit && {
      onSubmit: (data: LearnerData) => {
        if (editor.content.submission.get()) onSubmit(data)
      },
    }),
  })
  return editor
}

export function checkWorksheet(editor: Editor, worksheet: StoredValueOf<typeof Worksheet>) {
  return editor.batch(() => {
    let checked = 0
    for (const actions of collectiveExercises(editor, worksheet)) {
      if (actions.checkExercise("collective")) checked++
    }
    return checked
  })
}

function collectiveExercises(editor: Editor, worksheet: StoredValueOf<typeof Worksheet>) {
  return worksheet.children
    .children()
    .filter((unit) => unit.type !== "text")
    .map((unit) => unit.operations(editor))
    .filter((actions) => actions.interaction().type === "collective")
}

export function copyBlock(snapshot: SnapshotOf<typeof child>): SnapshotOf<typeof child> {
  const copy = { ...structuredClone(snapshot), id: crypto.randomUUID() }
  if (copy.type === "single-choice" || copy.type === "multiple-choice") {
    return {
      ...copy,
      options: copy.options.map((option) => ({ ...option, id: crypto.randomUUID() })),
    }
  }
  return copy
}
