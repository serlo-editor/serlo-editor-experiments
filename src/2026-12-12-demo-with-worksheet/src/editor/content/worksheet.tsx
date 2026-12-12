import { ArrowDown, ArrowUp, Copy, type LucideIcon, Trash2 } from "lucide-react"
import { Fragment, useEffect, useRef, useState } from "react"

import { ElementPicker } from "../components/ElementPicker"
import { unit, UnitView } from "../schema"
import type { HandleOf } from "../schema/types"
import { exerciseTypes } from "./exercise-types"
import { InteractiveVideo } from "./interactive-video"
import { emptyBlockText } from "./shared"
import { TextContent } from "./text"
import {
  duplicateWorksheetChild,
  insertWorksheetItem,
  moveWorksheetItem,
  removeWorksheetItem,
  sortedWorksheetItems,
  worksheetItems,
  type WorksheetChild,
  type WorksheetChildSnapshot,
  type WorksheetItems,
} from "./worksheet-items"

export const Worksheet = unit({
  type: "worksheet",
  fields: { items: worksheetItems },
  render: ({ handle }) => <WorksheetEditor items={handle.field("items")} />,
})
export type WorksheetHandle = HandleOf<typeof Worksheet>

const choices: {
  type: WorksheetChildSnapshot["type"]
  label: string
  create(): WorksheetChildSnapshot
}[] = [
  {
    type: TextContent.type,
    label: "Text",
    create: () => TextContent.createUnit({ content: emptyBlockText }),
  },
  ...exerciseTypes,
  {
    type: InteractiveVideo.type,
    label: "Interaktives Video",
    create: () => InteractiveVideo.createUnit({ src: "", marks: [] }),
  },
]

function WorksheetEditor({ items }: { items: WorksheetItems }) {
  const ordered = sortedWorksheetItems(items)
  const [focusId, setFocusId] = useState<string | null>(null)

  function insertion(beforeId: string | null) {
    return (
      <ElementPicker
        choices={choices}
        onSelect={(child) => {
          insertWorksheetItem(items, beforeId, child)
          setFocusId(child.id)
        }}
      />
    )
  }

  return (
    <div className="worksheet worksheet--editor">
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
            <WorksheetCard
              child={child}
              items={items}
              index={index}
              lastIndex={ordered.length - 1}
              nextId={ordered[index + 1]?.field("child").id ?? null}
              focus={focusId === child.id}
            />
            {insertion(ordered[index + 1]?.field("child").id ?? null)}
          </Fragment>
        )
      })}
    </div>
  )
}

function WorksheetCard({
  child,
  items,
  index,
  lastIndex,
  nextId,
  focus,
}: {
  child: WorksheetChild
  items: WorksheetItems
  index: number
  lastIndex: number
  nextId: string | null
  focus: boolean
}) {
  const [deleting, setDeleting] = useState(false)
  const card = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!focus) return
    const field = card.current?.querySelector<HTMLElement>(
      '.ProseMirror[contenteditable="true"], input:not([type="checkbox"]):not([type="radio"]), textarea',
    )
    field?.focus()
    card.current?.scrollIntoView({ block: "nearest" })
  }, [focus])

  return (
    <div ref={card} className="worksheet__item" data-id={child.id}>
      <div className="worksheet__item-header">
        {child.type === "text" ? <span>Text</span> : null}
        <div className="worksheet__actions">
          {index > 0 ? (
            <WorksheetAction
              icon={ArrowUp}
              label="Nach oben verschieben"
              onClick={() => moveWorksheetItem(items, child.id, -1)}
            />
          ) : null}
          {index < lastIndex ? (
            <WorksheetAction
              icon={ArrowDown}
              label="Nach unten verschieben"
              onClick={() => moveWorksheetItem(items, child.id, 1)}
            />
          ) : null}
          <WorksheetAction
            icon={Copy}
            label="Element duplizieren"
            onClick={() => insertWorksheetItem(items, nextId, duplicateWorksheetChild(child))}
          />
          <WorksheetAction
            icon={Trash2}
            label="Element löschen"
            onClick={() => setDeleting(true)}
          />
        </div>
      </div>
      {deleting ? (
        <div className="worksheet__confirm" role="group" aria-label="Element wirklich löschen?">
          <span>Element wirklich löschen?</span>
          <button type="button" onClick={() => setDeleting(false)}>
            Abbrechen
          </button>
          <button type="button" onClick={() => removeWorksheetItem(items, child.id)}>
            Löschen
          </button>
        </div>
      ) : null}
      <UnitView handle={child} />
    </div>
  )
}

function WorksheetAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon
  label: string
  onClick(): void
}) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick}>
      <Icon size={17} aria-hidden="true" />
    </button>
  )
}
