import { discriminatedUnion, type SnapshotOf, type StoredValueOf } from "@editor/schema"

import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"

export const arrangementElement = discriminatedUnion([
  RichTextBlock,
  MultipleChoice,
  SingleChoice,
  FillInTheBlank,
])
export type ElementSnapshot = SnapshotOf<typeof arrangementElement>
export type StoredElement = StoredValueOf<typeof arrangementElement>
