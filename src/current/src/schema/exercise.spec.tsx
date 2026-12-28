import { expect, expectTypeOf, test } from "bun:test"

import { Editor, EditorContext, EditorMode } from "@editor/editor"
import { describeWithStores } from "@editor/test-utils"
import { useTestDom } from "@editor/test-utils/dom"
import { inlineText } from "@editor/test-utils/inline-text"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"

import { arrangementAnswers, arrangementFeedbacks } from "../blocks/arrangement/responses.ts"
import { FreeText } from "../blocks/free-text/FreeText.tsx"
import { SingleChoice } from "../blocks/single-choice/SingleChoice.tsx"
import { BlockView, openRoot, type SnapshotOf, type StoredValueOf } from "./index.ts"

const product = {
  ...SingleChoice.defaultValue(),
  id: "product",
  options: [{ id: "forty-two", text: inlineText("42"), correct: true, feedback: "" }],
}
const withoutSolution = {
  ...product,
  options: [{ id: "forty-two", text: inlineText("42"), correct: false, feedback: "" }],
}
const submittedAnswer = {
  product: { type: "single-choice", selected: "forty-two" },
} satisfies SnapshotOf<typeof arrangementAnswers>
const teacherFeedback = {
  product: {
    type: "single-choice",
    comment: {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Reviewed" }] }],
    },
  },
} satisfies SnapshotOf<typeof arrangementFeedbacks>

useTestDom()

describeWithStores("stored exercise definitions", (getStore) => {
  test("direct binding keeps the exercise definition", () => {
    const value = openRoot(getStore(), SingleChoice, product)

    expect(value.definition).toBe(SingleChoice)
    expectTypeOf<StoredValueOf<typeof SingleChoice>["definition"]>().toEqualTypeOf<
      typeof SingleChoice
    >()
  })
})

test.each([
  { mode: EditorMode.EditingContent, learnerChoice: false, editable: false, feedback: false },
  { mode: EditorMode.Answering, learnerChoice: true, editable: true, feedback: false },
  { mode: EditorMode.GivingFeedback, learnerChoice: true, editable: false, feedback: true },
  { mode: EditorMode.ViewingFeedback, learnerChoice: true, editable: false, feedback: true },
])("$mode renders only the permitted learner and feedback data", (scenario) => {
  const { mode, learnerChoice, editable, feedback } = scenario
  const editor = createEditor(mode, { answers: submittedAnswer, feedbacks: teacherFeedback })
  const empty = createEditor(mode)

  try {
    using page = mountExercise(editor)
    const choice = page.host.querySelector<HTMLInputElement>('input[value="forty-two"]')

    expect(choice !== null).toBe(learnerChoice)
    expect(choice?.checked ?? false).toBe(learnerChoice)
    expect(choice !== null && !choice.disabled).toBe(editable)
    expect(page.host.textContent.includes("Reviewed")).toBe(feedback)
    expect(page.host.textContent.includes("Genau richtig!")).toBe(feedback)

    renderExerciseMarkup(empty)
    expect(empty.snapshot()).toEqual({
      content: product,
      answers: {},
      feedbacks: {},
      attempts: {},
      answeredAt: {},
    })
    expect(renderExerciseMarkup(empty).includes("Noch keine Antwort")).toBe(
      mode === EditorMode.GivingFeedback,
    )
  } finally {
    editor.dispose()
    empty.dispose()
  }
})

test("learner input is saved even when it cannot be evaluated", () => {
  const editor = createEditor(EditorMode.Answering, { content: withoutSolution })

  try {
    clickExerciseControl(editor, (host) => host.querySelector('input[type="radio"]'))

    expect(SingleChoice.inspect(editor.content, editor)).toEqual({
      kind: "answeredWithoutEvaluation",
    })
    expect(editor.snapshot()).toEqual({
      content: withoutSolution,
      answers: submittedAnswer,
      feedbacks: {},
      attempts: {},
      answeredAt: { product: expect.any(Number) },
    })
  } finally {
    editor.dispose()
  }
})

test("teacher input stores only teacher feedback, not the automatic result", () => {
  const editor = createEditor(EditorMode.GivingFeedback, { answers: submittedAnswer })

  try {
    clickExerciseControl(editor, (host) =>
      Array.from(host.querySelectorAll("button")).find((button) =>
        button.textContent.includes("Rückmeldung schreiben"),
      ),
    )

    expect(editor.snapshot()).toEqual({
      content: product,
      answers: submittedAnswer,
      feedbacks: { product: SingleChoice.feedback.defaultValue() },
      attempts: {},
      answeredAt: {},
    })
  } finally {
    editor.dispose()
  }
})

test("learner review shows derived feedback without exposing edits or saving the result", () => {
  const editor = createEditor(EditorMode.Answering, { answers: submittedAnswer })

  try {
    const host = document.createElement("div")
    host.innerHTML = renderExerciseMarkup(editor, true)

    expect(host.textContent).toContain("Genau richtig!")
    expect(host.querySelector('input[type="radio"][disabled]:checked')).not.toBeNull()
    expect(editor.snapshot()).toEqual({
      content: product,
      answers: submittedAnswer,
      feedbacks: {},
      attempts: {},
      answeredAt: {},
    })
  } finally {
    editor.dispose()
  }
})

test("a submitted response without an evaluator has no automatic result", () => {
  const editor = new Editor({
    mode: EditorMode.ViewingFeedback,
    schema: FreeText,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    initialSnapshot: {
      content: { ...FreeText.defaultValue(), id: "open", minLength: 0 },
      answers: { open: { type: "free-text", value: "My explanation", submitted: true } },
      feedbacks: {},
      attempts: {},
    },
  })

  try {
    const html = renderToStaticMarkup(
      <EditorContext.Provider value={editor}>
        <BlockView value={editor.content} />
      </EditorContext.Provider>,
    )

    expect(html).toContain("My explanation")
    expect(FreeText.inspect(editor.content, editor)).toEqual({ kind: "answeredWithoutEvaluation" })
  } finally {
    editor.dispose()
  }
})

test.each([
  { label: "missing", answers: { other: submittedAnswer.product }, kind: "noAnswer" },
  { label: "ready", answers: submittedAnswer, kind: "evaluable" },
])("inspects the response by definition and stable ID without mounting ($label)", (scenario) => {
  const editor = createEditor(EditorMode.EditingContent, { answers: scenario.answers })

  try {
    const response = SingleChoice.inspect(editor.content, editor)

    expect(response.kind).toBe(scenario.kind)
    if (response.kind === "evaluable") expect(response.evaluate().correct).toBe(true)
  } finally {
    editor.dispose()
  }
})

test.each([
  {
    record: "answer",
    mode: EditorMode.Answering,
    records: { answers: { product: FreeText.answer.defaultValue() } },
  },
  {
    record: "feedback",
    mode: EditorMode.ViewingFeedback,
    records: { feedbacks: { product: FreeText.feedback.defaultValue() } },
  },
])("rejects $record belonging to another exercise during rendering", ({ mode, records }) => {
  const editor = createEditor(mode, records)

  try {
    expect(() => renderExerciseMarkup(editor)).toThrow(Error)
  } finally {
    editor.dispose()
  }
})

function renderExerciseMarkup(editor: ReturnType<typeof createEditor>, review = false) {
  return renderToStaticMarkup(
    <EditorContext.Provider value={editor}>
      {review ? (
        <SingleChoice.render value={editor.content} review />
      ) : (
        <BlockView value={editor.content} />
      )}
    </EditorContext.Provider>,
  )
}

function clickExerciseControl(
  editor: ReturnType<typeof createEditor>,
  find: (host: HTMLElement) => HTMLElement | null | undefined,
) {
  using page = mountExercise(editor)
  const control = find(page.host)
  if (!control) throw new Error("Missing exercise control.")
  flushSync(() => control.click())
}

function mountExercise(editor: ReturnType<typeof createEditor>) {
  const host = document.createElement("div")
  const root = createRoot(host)
  flushSync(() =>
    root.render(
      <EditorContext.Provider value={editor}>
        <BlockView value={editor.content} />
      </EditorContext.Provider>,
    ),
  )
  return { host, [Symbol.dispose]: () => root.unmount() }
}

function createEditor(
  mode: EditorMode,
  {
    content = product,
    answers = {},
    feedbacks = {},
  }: {
    content?: SnapshotOf<typeof SingleChoice>
    answers?: SnapshotOf<typeof arrangementAnswers>
    feedbacks?: SnapshotOf<typeof arrangementFeedbacks>
  } = {},
) {
  return new Editor({
    mode,
    schema: SingleChoice,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    initialSnapshot: { content, answers, feedbacks, attempts: {} },
  })
}
