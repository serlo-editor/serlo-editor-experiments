import { discriminatedUnion, record } from "@editor/schema"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"

export const arrangementAnswers = record(
  discriminatedUnion([MultipleChoice.answer, SingleChoice.answer]),
)
export const arrangementFeedbacks = record(
  discriminatedUnion([MultipleChoice.feedback, SingleChoice.feedback]),
)
