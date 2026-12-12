import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"

import type { RichTextJSON } from "../rich-text"
import { array, childUnit, number, object, unit, UnitView } from "../schema"
import type { HandleOf, SnapshotOf } from "../schema/types"
import { DragAndDropBlanks, FillInTheBlank } from "./blanks"
import { MultipleChoice, SingleChoice } from "./choice"
import { exerciseChild, exerciseTypes } from "./exercise-types"
import { FreeText } from "./free-text"
import { ImageDragAndDrop } from "./image-drag-and-drop"
import { InteractiveVideo } from "./interactive-video"
import { TextContent } from "./text"
import { TextInput } from "./text-input"

const worksheetChild = childUnit([
  TextContent,
  SingleChoice,
  MultipleChoice,
  TextInput,
  FillInTheBlank,
  DragAndDropBlanks,
  ImageDragAndDrop,
  FreeText,
  InteractiveVideo,
])
const worksheetItem = object({ position: number(), child: worksheetChild })
const worksheetItems = array(worksheetItem)

export type WorksheetChild = HandleOf<typeof worksheetChild>
export type WorksheetChildSnapshot = SnapshotOf<typeof worksheetChild>
export type WorksheetItem = HandleOf<typeof worksheetItem>
export type WorksheetItems = HandleOf<typeof worksheetItems>

export const Worksheet = unit({
  type: "worksheet",
  fields: { items: worksheetItems },
  render: ({ handle }) => <WorksheetEditor items={handle.field("items")} />,
})
export type WorksheetHandle = HandleOf<typeof Worksheet>

export function sortedWorksheetItems(items: WorksheetItems): WorksheetItem[] {
  return items.children().sort((a, b) => {
    const difference = a.field("position").get() - b.field("position").get()
    return difference || a.field("child").id.localeCompare(b.field("child").id)
  })
}

/** Positions keep Yjs unit and rich-text references intact when an item moves. */
export function moveWorksheetItem(items: WorksheetItems, id: string, direction: -1 | 1): void {
  const ordered = sortedWorksheetItems(items)
  const index = ordered.findIndex((item) => item.field("child").id === id)
  const target = ordered[index + direction]
  if (index < 0 || !target) return
  const moving = ordered[index]!
  // Place beyond the neighbor, but before the next item in the requested direction.
  const next = ordered[index + 2 * direction]
  const neighbor = target.field("position").get()
  const boundary = next?.field("position").get() ?? neighbor + direction * 2
  const position = (neighbor + boundary) / 2
  if (Number.isFinite(position) && position !== neighbor && position !== boundary) {
    moving.field("position").set(position)
    return
  }
  // Pathological floating-point exhaustion: re-space without replacing child units.
  const reordered = ordered.filter((item) => item !== moving)
  reordered.splice(index + direction, 0, moving)
  reordered.forEach((item, position) => item.field("position").set(position))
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
  const before = ordered[index - 1]?.field("position").get()
  const after = ordered[index]?.field("position").get()
  let position =
    before === undefined
      ? (after ?? 1) - 1
      : after === undefined
        ? before + 1
        : (before + after) / 2
  if (!Number.isFinite(position) || position === before || position === after) {
    ordered.forEach((item, offset) => item.field("position").set(offset * 2))
    position = index * 2 - 1
  }
  items.insert(items.length, { position, child })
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
      marks: snapshot.marks.map((mark) => ({ ...mark, child: duplicateVideoChild(mark.child) })),
    })
  }
  return { ...snapshot, id: crypto.randomUUID() }
}

function duplicateVideoChild(
  child: SnapshotOf<typeof exerciseChild>,
): SnapshotOf<typeof exerciseChild> {
  return { ...child, id: crypto.randomUUID() }
}

const emptyBlock: RichTextJSON = { type: "doc", content: [{ type: "paragraph" }] }

const choices: {
  type: WorksheetChildSnapshot["type"]
  label: string
  create(): WorksheetChildSnapshot
}[] = [
  { type: "text", label: "Text", create: () => TextContent.createUnit({ content: emptyBlock }) },
  ...exerciseTypes,
  {
    type: "interactive-video",
    label: "Interaktives Video",
    create: () => InteractiveVideo.createUnit({ src: "", marks: [] }),
  },
]

function WorksheetEditor({ items }: { items: WorksheetItems }) {
  const ordered = sortedWorksheetItems(items)
  const [openBefore, setOpenBefore] = useState<string | null | undefined>()
  const [deleting, setDeleting] = useState<string | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    if (openBefore === undefined) return
    const onPointerDown = (event: PointerEvent) => {
      if (
        !(event.target instanceof Node) ||
        !(
          opener.current?.contains(event.target) ||
          container.current?.querySelector(".worksheet__picker")?.contains(event.target)
        )
      )
        setOpenBefore(undefined)
    }
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      setOpenBefore(undefined)
      opener.current?.focus()
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("keydown", onEscape)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("keydown", onEscape)
    }
  }, [openBefore])

  useEffect(() => {
    if (!pendingFocus.current) return
    const id = pendingFocus.current
    const card = [
      ...(container.current?.querySelectorAll<HTMLElement>("[data-worksheet-unit-id]") ?? []),
    ].find((element) => element.dataset.worksheetUnitId === id)
    const field = card?.querySelector<HTMLElement>(
      '.ProseMirror[contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]), textarea',
    )
    if (!field) return
    field.focus()
    card?.scrollIntoView({ block: "nearest" })
    pendingFocus.current = null
  }, [ordered])

  function insertion(beforeId: string | null) {
    return (
      <div className="worksheet__insertion">
        <button
          type="button"
          className="worksheet__insert"
          aria-expanded={openBefore === beforeId}
          onClick={(event) => {
            opener.current = event.currentTarget
            setOpenBefore(openBefore === beforeId ? undefined : beforeId)
          }}
        >
          <Plus size={16} aria-hidden="true" /> Element hinzufügen
        </button>
        {openBefore === beforeId ? (
          <div className="worksheet__picker" role="group" aria-label="Element auswählen">
            {choices.map(({ label, create }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  const child = create()
                  insertWorksheetItem(items, beforeId, child)
                  pendingFocus.current = child.id
                  setOpenBefore(undefined)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div ref={container} className="worksheet worksheet--editor">
      {ordered.length === 0 ? (
        <p className="worksheet__empty">
          Dein Arbeitsblatt ist leer. Füge einen Text oder eine Aufgabe hinzu.
        </p>
      ) : null}
      {insertion(ordered[0]?.field("child").id ?? null)}
      {ordered.map((item, index) => {
        const child = item.field("child")
        return (
          <Fragment key={child.id}>
            <div data-worksheet-unit-id={child.id} className="worksheet__item">
              <div className="worksheet__item-header">
                <span>
                  {choices.find((choice) => choice.type === child.type)?.label ?? child.type}
                </span>
                <div className="worksheet__actions">
                  <button
                    type="button"
                    aria-label="Nach oben verschieben"
                    title="Nach oben verschieben"
                    disabled={index === 0}
                    onClick={() => moveWorksheetItem(items, child.id, -1)}
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label="Nach unten verschieben"
                    title="Nach unten verschieben"
                    disabled={index === ordered.length - 1}
                    onClick={() => moveWorksheetItem(items, child.id, 1)}
                  >
                    <ArrowDown size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label="Element duplizieren"
                    title="Duplizieren"
                    onClick={() =>
                      insertWorksheetItem(
                        items,
                        ordered[index + 1]?.field("child").id ?? null,
                        duplicateWorksheetChild(child),
                      )
                    }
                  >
                    <Copy size={17} />
                  </button>
                  <button
                    type="button"
                    aria-label="Element löschen"
                    title="Löschen"
                    onClick={() => setDeleting(child.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
              {deleting === child.id ? (
                <div
                  className="worksheet__confirm"
                  role="group"
                  aria-label="Element wirklich löschen?"
                >
                  <span>Element wirklich löschen?</span>
                  <button type="button" onClick={() => setDeleting(null)}>
                    Abbrechen
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeWorksheetItem(items, child.id)
                      setDeleting(null)
                    }}
                  >
                    Löschen
                  </button>
                </div>
              ) : null}
              <UnitView handle={child} />
            </div>
            {insertion(ordered[index + 1]?.field("child").id ?? null)}
          </Fragment>
        )
      })}
    </div>
  )
}
