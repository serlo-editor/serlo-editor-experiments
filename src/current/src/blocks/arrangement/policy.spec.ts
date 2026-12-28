import { expect, test } from "bun:test"

import { Editor, type EditorOptions } from "@editor/editor"
import { record, type SnapshotOf } from "@editor/schema"
import { inlineText } from "@editor/test-utils/inline-text"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { Worksheet } from "../worksheet/Worksheet.tsx"

const options = {
  schema: Worksheet,
  answersSchema: record(MultipleChoice.answer),
  feedbacksSchema: record(MultipleChoice.feedback),
}

test("policy edits survive reopening the document without changing learner data", () => {
  const exercise = MultipleChoice.createSnapshot({
    task: MultipleChoice.fields.task.defaultValue(),
    options: [{ id: "two", text: inlineText("2"), correct: true }],
  })
  const initialSnapshot = {
    content: Worksheet.createSnapshot({
      policy: { type: "practice", retries: "unlimited" },
      items: [exercise],
    }),
    answers: { [exercise.id]: { type: "multiple-choice", selected: ["two"] } },
    feedbacks: {
      [exercise.id]: {
        type: "multiple-choice",
        comment: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Gut!" }] }],
        },
      },
    },
    attempts: { [exercise.id]: 2 },
    answeredAt: { [exercise.id]: 1 },
  } satisfies Parameters<typeof open>[0]
  const policies = [
    { type: "submission" },
    { type: "practice", retries: 0 },
    { type: "practice", retries: 3 },
    { type: "practice", retries: "unlimited" },
  ] satisfies SnapshotOf<typeof Worksheet>["policy"][]
  let editor = open(initialSnapshot)

  try {
    for (const policy of policies) {
      editor.content.policy.set(policy)
      const saved = editor.snapshot()
      editor.dispose()
      editor = open(saved)

      expect(editor.snapshot()).toEqual({
        ...initialSnapshot,
        content: { ...initialSnapshot.content, policy },
      })
    }
  } finally {
    editor.dispose()
  }
})

test("an invalid retry count leaves the authored policy unchanged", () => {
  const editor = new Editor({ schema: Worksheet })

  try {
    editor.content.policy.set({ type: "submission" })
    const before = editor.snapshot()

    expect(() => editor.content.policy.set({ type: "practice", retries: 1.5 })).toThrow(TypeError)
    expect(editor.snapshot()).toEqual(before)
  } finally {
    editor.dispose()
  }
})

function open(
  initialSnapshot: EditorOptions<
    typeof Worksheet,
    typeof options.answersSchema,
    typeof options.feedbacksSchema
  >["initialSnapshot"],
) {
  return new Editor({ ...options, initialSnapshot })
}
