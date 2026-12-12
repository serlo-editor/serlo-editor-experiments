import type { RichTextJSON } from "../rich-text"
import { childUnit } from "../schema"
import type { SnapshotOf } from "../schema/types"
import { DragAndDropBlanks, FillInTheBlank } from "./blanks"
import { MultipleChoice, SingleChoice } from "./choice"
import { FreeText } from "./free-text"
import { ImageDragAndDrop } from "./image-drag-and-drop"
import { emptyInlineText } from "./shared"
import { TextInput } from "./text-input"

export const exerciseChild = childUnit([
  SingleChoice,
  MultipleChoice,
  TextInput,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  FreeText,
])

const emptyText: RichTextJSON = { type: "doc", content: [{ type: "paragraph" }] }

/** Empty authoring units shared by video marks and worksheets. */
export const exerciseTypes: {
  type: SnapshotOf<typeof exerciseChild>["type"]
  label: string
  create: () => SnapshotOf<typeof exerciseChild>
}[] = [
  {
    type: "single-choice",
    label: "Single Choice",
    create: () =>
      SingleChoice.createUnit({
        task: emptyText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    type: "multiple-choice",
    label: "Multiple Choice",
    create: () =>
      MultipleChoice.createUnit({
        task: emptyText,
        options: [
          { isCorrect: true, text: emptyInlineText },
          { isCorrect: false, text: emptyInlineText },
        ],
      }),
  },
  {
    type: "text-input",
    label: "Texteingabe",
    create: () => TextInput.createUnit({ task: emptyText, answers: [emptyInlineText] }),
  },
  {
    type: "fill-in-the-blank",
    label: "Lückentext",
    create: () => FillInTheBlank.createUnit({ content: emptyText }),
  },
  {
    type: "drag-and-drop-blanks",
    label: "Lückentext (Drag & Drop)",
    create: () => DragAndDropBlanks.createUnit({ content: emptyText, extraAnswers: [] }),
  },
  {
    type: "image-drag-and-drop",
    label: "Drag & Drop Bild",
    create: () =>
      ImageDragAndDrop.createUnit({
        task: emptyText,
        image: "",
        zonesVisible: true,
        zones: [],
        extraAnswers: [],
      }),
  },
  {
    type: "free-text",
    label: "Freitext",
    create: () => FreeText.createUnit({ task: emptyText, minLength: 0 }),
  },
]
