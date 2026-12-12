import { childUnit, array } from "../schema"
import type { HandleOf, SnapshotOf } from "../schema/types"
import { Worksheet } from "./worksheet"
import { worksheetDefinitions } from "./worksheet-items"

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
export { Worksheet, type WorksheetHandle } from "./worksheet"
export { sortedWorksheetItems, type WorksheetChild } from "./worksheet-items"

export const Root = array(childUnit([...worksheetDefinitions, Worksheet]))
export type RootHandle = HandleOf<typeof Root>
export type RootSnapshot = SnapshotOf<typeof Root>
export type ContentHandle = ReturnType<RootHandle["children"]>[number]
