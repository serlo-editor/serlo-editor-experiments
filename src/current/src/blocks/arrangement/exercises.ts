import { discriminatedUnion, type StoredValueOf } from "@editor/schema"

import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"

export const exerciseBlockDefinitions = [
  MultipleChoice,
  SingleChoice,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  TextInput,
  FreeText,
] as const

export const exerciseBlockSchema = discriminatedUnion(exerciseBlockDefinitions)
export type StoredExerciseBlock = StoredValueOf<typeof exerciseBlockSchema>
