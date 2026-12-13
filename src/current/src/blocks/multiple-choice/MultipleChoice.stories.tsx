import { Editor, EditorMode, SerloEditor } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { useEffect, useState } from "react"

import { MultipleChoice } from "./MultipleChoice.tsx"

const content = {
  id: "primes",
  type: "multiple-choice",
  task: {
    type: "doc",
    content: [
      { type: "paragraph", content: [{ type: "text", text: "Welche Zahlen sind Primzahlen?" }] },
    ],
  },
  options: [
    { id: "two", text: "2", correct: true },
    { id: "four", text: "4", correct: false },
    { id: "seven", text: "7", correct: true },
    { id: "draft", text: "", correct: false },
  ],
} satisfies SnapshotOf<typeof MultipleChoice>

export const Authoring = standalone(EditorMode.EditingContent)
export const Learner = standalone(EditorMode.Answering)
export const GivingFeedback = standalone(EditorMode.GivingFeedback, ["two", "four"])
export const ViewingFeedback = standalone(EditorMode.ViewingFeedback, ["two", "seven"])

function standalone(mode: EditorMode, selected?: readonly string[]) {
  return function StandaloneMultipleChoice() {
    const [editor, setEditor] = useState<Editor | null>(null)

    useEffect(() => {
      const next = new Editor({
        mode,
        schema: MultipleChoice,
        answersSchema: record(MultipleChoice.answer),
        feedbacksSchema: record(MultipleChoice.feedback),
        initialSnapshot: {
          content,
          answers: selected ? { primes: { type: "multiple-choice", selected } } : {},
          feedbacks:
            mode === EditorMode.ViewingFeedback
              ? {
                  primes: {
                    type: "multiple-choice",
                    comment: {
                      type: "doc",
                      content: [
                        {
                          type: "paragraph",
                          content: [
                            { type: "text", text: "Gut erkannt:", marks: [{ type: "bold" }] },
                            { type: "text", text: " Auch 2 ist eine Primzahl." },
                          ],
                        },
                      ],
                    },
                  },
                }
              : {},
          attempts: {},
        },
      })
      setEditor(next)
      return () => next.dispose()
    }, [])

    return (
      editor && (
        <>
          {mode === EditorMode.GivingFeedback && (
            <button type="button" onClick={() => editor.setMode(EditorMode.ViewingFeedback)}>
              Rückmeldung ansehen
            </button>
          )}
          <SerloEditor editor={editor} />
        </>
      )
    )
  }
}
