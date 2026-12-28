import type { Editor } from "@editor/editor"
import { readGaps } from "@editor/rich-text/gaps"

import type { StoredElement } from "../blocks/arrangement/element.ts"
import { exerciseBlockSchema, type StoredExerciseBlock } from "../blocks/arrangement/exercises.ts"
import { InteractiveVideo } from "../blocks/interactive-video/InteractiveVideo.tsx"
import { gapDocument } from "../blocks/shared-components/rich-text-field/definition.ts"
import { SingleElement } from "../blocks/single-element/SingleElement.tsx"
import { Worksheet } from "../blocks/worksheet/Worksheet.tsx"

/** Gives every exercise without a stored answer an example answer and returns their IDs. */
export function addFallbackAnswers(editor: Editor): string[] {
  const unanswered = exercisesIn(editor.content).filter(({ id }) => !editor.answers.get(id))
  editor.batch(() => {
    for (const exercise of unanswered) {
      editor.answers.set(exercise.id, exampleAnswer(exercise))
      editor.answeredAt.set(exercise.id, Date.now())
    }
  })
  return unanswered.map(({ id }) => id)
}

export function removeAnswers(editor: Editor, ids: readonly string[]) {
  editor.batch(() => {
    for (const id of ids) {
      editor.answers.remove(id)
      editor.answeredAt.remove(id)
    }
  })
}

/** Gives every exercise without stored feedback an example comment and returns their IDs. */
export function addFallbackFeedbacks(editor: Editor): string[] {
  const unreviewed = exercisesIn(editor.content).filter(({ id }) => !editor.feedbacks.get(id))
  editor.batch(() => {
    for (const { id, type } of unreviewed) editor.feedbacks.set(id, exampleFeedback(type))
  })
  return unreviewed.map(({ id }) => id)
}

export function removeFeedbacks(editor: Editor, ids: readonly string[]) {
  editor.batch(() => ids.forEach((id) => editor.feedbacks.remove(id)))
}

function exercisesIn(content: Editor["content"]): StoredExerciseBlock[] {
  let elements: StoredElement[] = []
  if (SingleElement.is(content)) elements = [content.element]
  else if (Worksheet.is(content)) elements = content.items.orderedChildren()

  return elements.flatMap((element) => {
    if (InteractiveVideo.is(element)) return element.marks.map((mark) => mark.child)
    return exerciseBlockSchema.is(element) ? [element] : []
  })
}

function exampleFeedback(type: StoredExerciseBlock["type"]) {
  const text = "Das ist eine Beispielrückmeldung. Gut gemacht, weiter so!"
  return {
    type,
    comment: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] },
  }
}

function exampleAnswer(exercise: StoredExerciseBlock) {
  const unit = exercise.snapshot()
  const { type } = unit
  switch (type) {
    case "multiple-choice":
      return { type, selected: unit.options.slice(0, 1).map(({ id }) => id) }
    case "single-choice":
      return { type, selected: unit.options[0]?.id ?? "" }
    case "text-input":
      return { type, value: unit.answers[0]?.text || "Beispielantwort" }
    case "free-text":
      return {
        type,
        value: "Das ist eine Beispielantwort. ".repeat(Math.ceil((unit.minLength + 1) / 29)).trim(),
        submitted: true,
      }
    case "fill-in-the-blank":
      return {
        type,
        values: Object.fromEntries(
          readGaps(gapDocument(unit.content)).map(({ id, solution }) => [id, solution]),
        ),
      }
    case "drag-and-drop-blanks":
      return {
        type,
        placements: Object.fromEntries(
          readGaps(gapDocument(unit.content)).map(({ id }) => [id, `gap:${id}`]),
        ),
      }
    case "image-drag-and-drop":
      return {
        type,
        placements: Object.fromEntries(
          unit.zones.flatMap((zone) => zone.answers.map(({ id }) => [`answer:${id}`, zone.id])),
        ),
      }
  }
}
