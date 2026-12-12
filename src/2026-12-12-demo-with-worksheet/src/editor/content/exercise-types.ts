import { childUnit } from "../schema"
import type { SnapshotOf } from "../schema/types"
import { DragAndDropBlanks, FillInTheBlank } from "./blanks"
import { MultipleChoice, SingleChoice } from "./choice"
import { FreeText } from "./free-text"
import { ImageDragAndDrop } from "./image-drag-and-drop"
import { emptyBlockText, emptyInlineText } from "./shared"
import { TextInput } from "./text-input"

export const exerciseDefinitions = [
  SingleChoice,
  MultipleChoice,
  TextInput,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  FreeText,
]
export const exerciseChild = childUnit(exerciseDefinitions)

/** Empty authoring units shared by video marks and worksheets. */
export const exerciseTypes: {
  type: SnapshotOf<typeof exerciseChild>["type"]
  label: string
  create: () => SnapshotOf<typeof exerciseChild>
}[] = [
  {
    type: SingleChoice.type,
    label: "Single Choice",
    create: () =>
      SingleChoice.createUnit({
        task: emptyBlockText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    type: MultipleChoice.type,
    label: "Multiple Choice",
    create: () =>
      MultipleChoice.createUnit({
        task: emptyBlockText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    type: TextInput.type,
    label: "Texteingabe",
    create: () => TextInput.createUnit({ task: emptyBlockText, answers: [emptyInlineText] }),
  },
  {
    type: FillInTheBlank.type,
    label: "Lückentext",
    create: () => FillInTheBlank.createUnit({ content: emptyBlockText }),
  },
  {
    type: DragAndDropBlanks.type,
    label: "Lückentext (Drag & Drop)",
    create: () => DragAndDropBlanks.createUnit({ content: emptyBlockText, extraAnswers: [] }),
  },
  {
    type: ImageDragAndDrop.type,
    label: "Drag & Drop Bild",
    create: () =>
      ImageDragAndDrop.createUnit({
        task: emptyBlockText,
        image: "",
        zonesVisible: true,
        zones: [],
        extraAnswers: [],
      }),
  },
  {
    type: FreeText.type,
    label: "Freitext",
    create: () => FreeText.createUnit({ task: emptyBlockText, minLength: 0 }),
  },
]
