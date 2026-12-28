import { discriminatedUnion, record } from "@editor/schema"

import { exerciseBlockDefinitions } from "./exercises.ts"

const [first, ...rest] = exerciseBlockDefinitions

export const arrangementAnswers = record(
  discriminatedUnion([first.answer, ...rest.map((exercise) => exercise.answer)]),
)
export const arrangementFeedbacks = record(
  discriminatedUnion([first.feedback, ...rest.map((exercise) => exercise.feedback)]),
)
