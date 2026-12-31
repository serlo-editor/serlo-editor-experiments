import { union, record } from "@editor/schema"

import { exerciseBlockDefinitions } from "./exercises.ts"

const [first, ...rest] = exerciseBlockDefinitions

export const arrangementAnswers = record(
  union([first.answer, ...rest.map((exercise) => exercise.answer)]),
)
export const arrangementFeedbacks = record(
  union([first.feedback, ...rest.map((exercise) => exercise.feedback)]),
)
