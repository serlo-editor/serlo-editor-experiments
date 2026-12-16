import { discriminatedUnion, record } from "@editor/schema"

import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"

export const arrangementAnswers = record(
  discriminatedUnion([MultipleChoice.answer, SingleChoice.answer, FillInTheBlank.answer]),
)
export const arrangementFeedbacks = record(
  discriminatedUnion([MultipleChoice.feedback, SingleChoice.feedback, FillInTheBlank.feedback]),
)
