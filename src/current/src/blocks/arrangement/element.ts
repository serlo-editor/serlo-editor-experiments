import { discriminatedUnion, type SnapshotOf, type StoredValueOf } from "@editor/schema"

import { InteractiveVideo } from "../interactive-video/InteractiveVideo.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { exerciseBlockDefinitions } from "./exercises.ts"

export const arrangementElement = discriminatedUnion([
  RichTextBlock,
  ...exerciseBlockDefinitions,
  InteractiveVideo,
])
export type ElementSnapshot = SnapshotOf<typeof arrangementElement>
export type StoredElement = StoredValueOf<typeof arrangementElement>
