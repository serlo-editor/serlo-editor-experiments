import { discriminatedUnion, type SnapshotOf, type StoredValueOf } from "@editor/schema"

import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { InteractiveVideo } from "../interactive-video/InteractiveVideo.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"

export const arrangementElement = discriminatedUnion([
  RichTextBlock,
  MultipleChoice,
  SingleChoice,
  FillInTheBlank,
  FreeText,
  DragAndDropBlanks,
  ImageDragAndDrop,
  TextInput,
  InteractiveVideo,
])
export type ElementSnapshot = SnapshotOf<typeof arrangementElement>
export type StoredElement = StoredValueOf<typeof arrangementElement>
