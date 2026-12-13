import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { discriminatedUnion, record, type SnapshotOf } from "@editor/schema"
import { useEffect, useState, useSyncExternalStore } from "react"

import { MultipleChoice, SingleChoice } from "../choice/Choice.tsx"
import { SyncedEditorPreview } from "../shared-components/synced-editor-preview/SyncedEditorPreview.tsx"
import { Worksheet, worksheetConfig } from "./Worksheet.tsx"

const answersSchema = record(discriminatedUnion([SingleChoice.answer, MultipleChoice.answer]))
const feedbacksSchema = record(discriminatedUnion([SingleChoice.feedback, MultipleChoice.feedback]))
const initialContent: SnapshotOf<typeof Worksheet> = {
  id: "worksheet-demo",
  type: "worksheet",
  maxAttempts: 2,
  items: [
    {
      id: "single",
      type: "single-choice",
      question: "What is 2 + 2?",
      options: [
        { id: "4", text: "4", correct: true },
        { id: "5", text: "5", correct: false },
      ],
    },
    {
      id: "multiple",
      type: "multiple-choice",
      question: "Which are capitals?",
      options: [
        { id: "berlin", text: "Berlin", correct: true },
        { id: "paris", text: "Paris", correct: true },
        { id: "london", text: "London", correct: true },
        { id: "munich", text: "Munich", correct: false },
      ],
    },
  ],
}

function createWorksheet(mode: EditorMode, content: SnapshotOf<typeof Worksheet> = initialContent) {
  return new Editor({
    schema: Worksheet,
    worksheet: worksheetConfig,
    mode,
    answersSchema,
    feedbacksSchema,
    initialSnapshot: { content, answers: {}, feedbacks: {} },
  })
}

export function AuthoringAndPreview() {
  const [author] = useState(() => createWorksheet(EditorMode.EditingContent))
  const revision = useSyncExternalStore(author.subscribe, author.getRevision, author.getRevision)
  useEffect(() => () => author.dispose(), [author])
  return (
    <SyncedEditorPreview>
      {[
        <SerloEditor key="author" editor={author} />,
        <Preview key={revision} content={author.content.snapshot()} />,
      ]}
    </SyncedEditorPreview>
  )
}

function Preview({ content }: { content: SnapshotOf<typeof Worksheet> }) {
  const [editor] = useState(() => createWorksheet(EditorMode.Answering, content))
  useEffect(() => () => editor.dispose(), [editor])
  return <SerloEditor editor={editor} />
}

export function Answering() {
  const [editor] = useState(() => createWorksheet(EditorMode.Answering))
  useEffect(() => () => editor.dispose(), [editor])
  return <SerloEditor editor={editor} />
}
