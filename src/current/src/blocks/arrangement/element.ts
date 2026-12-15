import { discriminatedUnion, type SnapshotOf, type StoredValueOf } from "@editor/schema"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"

export const arrangementElement = discriminatedUnion([RichTextBlock, MultipleChoice])
export type ElementSnapshot = SnapshotOf<typeof arrangementElement>
export type StoredElement = StoredValueOf<typeof arrangementElement>
