import { expect, test } from "bun:test"

import { Editor } from "@editor/editor"

import { exerciseBlockSchema } from "../blocks/arrangement/exercises.ts"
import { arrangementAnswers, arrangementFeedbacks } from "../blocks/arrangement/responses.ts"
import { duplicateLabels } from "../blocks/drag-and-drop-blanks/story-fixture.ts"
import { geography } from "../blocks/fill-in-the-blank/story-fixture.ts"
import { FreeText } from "../blocks/free-text/FreeText.tsx"
import { imageExercise } from "../blocks/image-drag-and-drop/story-fixture.ts"
import { firstVideo } from "../blocks/interactive-video/story-fixture.ts"
import { MultipleChoice } from "../blocks/multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../blocks/single-choice/SingleChoice.tsx"
import { TextInput } from "../blocks/text-input/TextInput.tsx"
import { Worksheet } from "../blocks/worksheet/Worksheet.tsx"
import {
  addFallbackAnswers,
  addFallbackFeedbacks,
  removeAnswers,
  removeFeedbacks,
} from "./fallback-responses.ts"
import { inlineText } from "./inline-text.ts"

test("only exercises without a response get an example, which can be removed again", () => {
  const options = [{ id: "one", text: inlineText("1"), correct: true, feedback: "" }]
  const answered = { ...SingleChoice.defaultValue(), id: "answered", options }
  const answers = { answered: { type: "single-choice", selected: "one" } } as const
  const feedbacks = { answered: SingleChoice.feedback.defaultValue() }
  const editor = new Editor({
    schema: Worksheet,
    answersSchema: arrangementAnswers,
    feedbacksSchema: arrangementFeedbacks,
    initialSnapshot: {
      content: Worksheet.createSnapshot({
        policy: { type: "submission" },
        items: [
          answered,
          { ...MultipleChoice.defaultValue(), options },
          { ...SingleChoice.defaultValue(), options },
          { ...TextInput.defaultValue(), answers: [{ text: "Photosynthese", feedback: "" }] },
          { ...FreeText.defaultValue(), minLength: 100 },
          geography,
          duplicateLabels,
          imageExercise,
          firstVideo,
        ],
      }),
      answers,
      feedbacks,
      attempts: {},
    },
  })

  const ids = addFallbackAnswers(editor)

  expect(ids).toHaveLength(7 + firstVideo.marks.length)
  expect(editor.answers.get("answered")?.snapshot()).toEqual(answers.answered)
  for (const item of editor.content.items.orderedChildren().filter(exerciseBlockSchema.is)) {
    expect(item.definition.inspect(item, editor).kind, item.type).not.toBe("noAnswer")
  }

  removeAnswers(editor, ids)
  expect(editor.answers.snapshot()).toEqual(answers)

  const feedbackIds = addFallbackFeedbacks(editor)
  expect(feedbackIds).toEqual(ids)
  expect(JSON.stringify(editor.feedbacks.get(geography.id)?.snapshot())).toContain(
    "Beispielrückmeldung",
  )
  removeFeedbacks(editor, feedbackIds)
  expect(editor.feedbacks.snapshot()).toEqual(feedbacks)
  editor.dispose()
})
