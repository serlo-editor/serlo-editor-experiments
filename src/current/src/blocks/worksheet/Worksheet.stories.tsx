import { EditorMode, SerloEditor } from "@editor/editor"
import { useEffect, useState } from "react"

import { example } from "./example.ts"
import { createWorksheetEditor, type WorksheetContent } from "./Worksheet.tsx"
import { WorksheetPreview } from "./WorksheetPreview.tsx"

export function Authoring() {
  return <Demo mode={EditorMode.EditingContent} />
}

export function Learner() {
  return <Demo mode={EditorMode.Answering} />
}

export function ReadOnly() {
  return <Demo mode={EditorMode.ReadOnly} />
}

const single: WorksheetContent = {
  ...example,
  submission: false,
  defaultInteraction: { type: "individual", maxAttempts: 2 },
  children: example.children.filter((item) => item.type === "single-choice"),
}

export function SingleChoice() {
  return <Demo mode={EditorMode.EditingContent} content={single} />
}

function Demo({ mode, content = example }: { mode: EditorMode; content?: WorksheetContent }) {
  const [editor, setEditor] = useState<ReturnType<typeof createWorksheetEditor>>()
  const [submitted, setSubmitted] = useState(false)
  useEffect(() => {
    const next = createWorksheetEditor({
      mode,
      content,
      onSubmit: () => {
        setSubmitted(true)
        next.setMode(EditorMode.ViewingFeedback)
      },
    })
    setEditor(next)
    return () => next.dispose()
  }, [mode, content])
  if (!editor) return null
  if (mode === EditorMode.EditingContent && !submitted) return <WorksheetPreview editor={editor} />
  return (
    <>
      {submitted && <p role="status">Arbeitsblatt abgegeben</p>}
      <SerloEditor editor={editor} />
    </>
  )
}
