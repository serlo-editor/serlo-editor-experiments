import { array, childUnit, number, object } from "../schema"
import type { HandleOf, SnapshotOf } from "../schema/types"
import { exerciseDefinitions } from "./exercise-types"
import { InteractiveVideo } from "./interactive-video"
import { TextContent } from "./text"

export const worksheetDefinitions = [TextContent, ...exerciseDefinitions, InteractiveVideo]
const worksheetChild = childUnit(worksheetDefinitions)
const worksheetItem = object({ position: number(), child: worksheetChild })
export const worksheetItems = array(worksheetItem)

export type WorksheetChild = HandleOf<typeof worksheetChild>
export type WorksheetChildSnapshot = SnapshotOf<typeof worksheetChild>
export type WorksheetItem = HandleOf<typeof worksheetItem>
export type WorksheetItems = HandleOf<typeof worksheetItems>

export function sortedWorksheetItems(items: WorksheetItems): WorksheetItem[] {
  return items.children().sort((a, b) => {
    const difference = a.field("position").get() - b.field("position").get()
    if (difference) return difference
    const aId = a.field("child").id
    const bId = b.field("child").id
    return aId < bId ? -1 : aId > bId ? 1 : 0
  })
}

/** Positions keep Yjs unit and rich-text references intact when an item moves. */
export function moveWorksheetItem(items: WorksheetItems, id: string, direction: -1 | 1): void {
  const ordered = sortedWorksheetItems(items)
  const index = ordered.findIndex((item) => item.field("child").id === id)
  const destination = index + direction
  if (index < 0 || !ordered[destination]) return
  const [moving] = ordered.splice(index, 1)
  moving!.field("position").set(positionAt(ordered, destination))
}

export function insertWorksheetItem(
  items: WorksheetItems,
  beforeId: string | null,
  child: WorksheetChildSnapshot,
): void {
  const ordered = sortedWorksheetItems(items)
  const index =
    beforeId === null
      ? ordered.length
      : ordered.findIndex((item) => item.field("child").id === beforeId)
  if (index < 0) return
  items.insert(items.length, { position: positionAt(ordered, index), child })
}

export function removeWorksheetItem(items: WorksheetItems, id: string): void {
  const index = items.children().findIndex((item) => item.field("child").id === id)
  if (index !== -1) items.remove(index)
}

/** Copy authored JSON but regenerate unit identities, including video mark children. */
export function duplicateWorksheetChild(child: WorksheetChild): WorksheetChildSnapshot {
  const snapshot = child.snapshot()
  if (snapshot.type === "interactive-video") {
    return InteractiveVideo.createUnit({
      src: snapshot.src,
      marks: snapshot.marks.map((mark) => ({
        ...mark,
        child: { ...mark.child, id: crypto.randomUUID() },
      })),
    })
  }
  return { ...snapshot, id: crypto.randomUUID() }
}

/** Re-space only when midpoint precision runs out; never recreate child units. */
function positionAt(ordered: WorksheetItem[], index: number): number {
  const previous = ordered[index - 1]?.field("position").get()
  const next = ordered[index]?.field("position").get()
  const position = positionBetween(previous, next)
  if (Number.isFinite(position) && position !== previous && position !== next) return position
  ordered.forEach((item, offset) => item.field("position").set(offset * 2))
  return index * 2 - 1
}

function positionBetween(previous: number | undefined, next: number | undefined): number {
  if (previous === undefined) return (next ?? 1) - 1
  if (next === undefined) return previous + 1
  return (previous + next) / 2
}
