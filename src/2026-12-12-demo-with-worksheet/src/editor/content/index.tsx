import { childUnit, array } from "../schema"
import type { HandleOf, SnapshotOf } from "../schema/types"
import { DragAndDropBlanks, FillInTheBlank } from "./blanks"
import { MultipleChoice, SingleChoice } from "./choice"
import { FreeText } from "./free-text"
import { ImageDragAndDrop } from "./image-drag-and-drop"
import { InteractiveVideo } from "./interactive-video"
import { TextContent } from "./text"
import { TextInput } from "./text-input"
import { Worksheet } from "./worksheet"

export { DragAndDropBlanks, FillInTheBlank } from "./blanks"
export { MultipleChoice, SingleChoice, type ChoiceHandle } from "./choice"
export { FreeText } from "./free-text"
export {
  ImageDragAndDrop,
  zoneRect,
  zoneStyle,
  type Rect,
  type ZoneHandle,
} from "./image-drag-and-drop"
export {
  formatTime,
  InteractiveVideo,
  MarkTimeline,
  markId,
  markTitle,
  sortedMarks,
  type MarkChildHandle,
  type MarkHandle,
} from "./interactive-video"
export { TextContent } from "./text"
export { TextInput } from "./text-input"
export {
  Worksheet,
  sortedWorksheetItems,
  type WorksheetHandle,
  type WorksheetChild,
} from "./worksheet"

export const Root = array(
  childUnit([
    TextContent,
    SingleChoice,
    MultipleChoice,
    TextInput,
    FillInTheBlank,
    DragAndDropBlanks,
    ImageDragAndDrop,
    FreeText,
    InteractiveVideo,
    Worksheet,
  ]),
)
export type RootHandle = HandleOf<typeof Root>
export type RootSnapshot = SnapshotOf<typeof Root>
export type ContentHandle = ReturnType<RootHandle["children"]>[number]
