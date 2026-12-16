import { discriminatedUnion, record } from "@editor/schema"

import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"

export const arrangementAnswers = record(
  discriminatedUnion([
    MultipleChoice.answer,
    SingleChoice.answer,
    FillInTheBlank.answer,
    FreeText.answer,
    DragAndDropBlanks.answer,
    ImageDragAndDrop.answer,
    TextInput.answer,
  ]),
)
export const arrangementFeedbacks = record(
  discriminatedUnion([
    MultipleChoice.feedback,
    SingleChoice.feedback,
    FillInTheBlank.feedback,
    FreeText.feedback,
    DragAndDropBlanks.feedback,
    ImageDragAndDrop.feedback,
    TextInput.feedback,
  ]),
)
