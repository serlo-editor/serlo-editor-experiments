import { EditorMode, useEditor } from "@editor/editor"
import { block, BlockView, type SnapshotOf, type StoredValueOf } from "@editor/schema"
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, type LucideIcon } from "lucide-react"
import { Fragment, useId, useLayoutEffect, useRef, useState, type ComponentProps } from "react"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { worksheetItems, type StoredItem } from "./items.ts"
import { worksheetPolicy } from "./policy.ts"
import { WorksheetPolicyField } from "./WorksheetPolicyField.tsx"

import styles from "./Worksheet.module.css"

export const Worksheet = block({
  type: "worksheet",
  fields: { policy: worksheetPolicy, items: worksheetItems },
  render: function WorksheetView({ value }) {
    const { mode } = useEditor()
    if (mode === EditorMode.EditingContent) {
      return <Authoring items={value.items} policy={value.policy} />
    }

    const items = value.items.children()
    return (
      <div className={styles.reading}>
        {items.length === 0 && <p className={styles.empty}>Dieses Arbeitsblatt ist noch leer.</p>}
        {items.map((item) => (
          <div className={styles.item} key={item.id} data-id={item.id}>
            <BlockView value={item} />
          </div>
        ))}
      </div>
    )
  },
})

type Item = SnapshotOf<typeof worksheetItems>[number]

function Authoring({
  items,
  policy,
}: {
  items: StoredValueOf<typeof worksheetItems>
  policy: StoredValueOf<typeof worksheetPolicy>
}) {
  const children = items.children()
  const [focusId, setFocusId] = useState<string>()

  function insert(beforeId: string | undefined, item: Item) {
    items.insert(beforeId, item)
    setFocusId(item.id)
  }

  return (
    <div className={styles.authoring}>
      <WorksheetPolicyField policy={policy} />
      {children.length === 0 && (
        <p className={styles.empty}>
          Dein Arbeitsblatt ist leer. Füge einen Text oder eine Aufgabe hinzu.
        </p>
      )}
      {children.map((item, index) => (
        <Fragment key={item.id}>
          <ElementPicker onSelect={(child) => insert(item.id, child)} />
          <WorksheetCard
            item={item}
            focus={item.id === focusId}
            moveUp={index > 0 ? () => items.move(item.id, -1) : undefined}
            moveDown={index < children.length - 1 ? () => items.move(item.id, 1) : undefined}
            duplicate={() => insert(children[index + 1]?.id, duplicateItem(item))}
            remove={() => items.remove(item.id)}
          />
        </Fragment>
      ))}
      <ElementPicker onSelect={(child) => insert(undefined, child)} />
    </div>
  )
}

function WorksheetCard({
  item,
  focus,
  moveUp,
  moveDown,
  duplicate,
  remove,
}: {
  item: StoredItem
  focus: boolean
  moveUp: (() => void) | undefined
  moveDown: (() => void) | undefined
  duplicate(): void
  remove(): void
}) {
  const card = useRef<HTMLDivElement>(null)
  const confirmId = useId()
  const confirm = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (focus) card.current?.querySelector<HTMLElement>('[role="textbox"]')?.focus()
  }, [focus])

  return (
    <div ref={card} className={styles.item} data-id={item.id}>
      <div className={styles.actions} role="group" aria-label="Element bearbeiten">
        <Action icon={ArrowUp} label="Nach oben verschieben" onClick={moveUp} disabled={!moveUp} />
        <Action
          icon={ArrowDown}
          label="Nach unten verschieben"
          onClick={moveDown}
          disabled={!moveDown}
        />
        <Action icon={Copy} label="Element duplizieren" onClick={duplicate} />
        <Action icon={Trash2} label="Element löschen" popoverTarget={confirmId} />
      </div>
      <div
        ref={confirm}
        id={confirmId}
        popover="auto"
        className={styles.confirm}
        role="group"
        aria-label="Element wirklich löschen?"
      >
        <span>Element wirklich löschen?</span>
        <div className={styles.confirmActions}>
          <button type="button" autoFocus popoverTarget={confirmId} popoverTargetAction="hide">
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => {
              confirm.current?.hidePopover()
              card.current?.nextElementSibling?.querySelector("button")?.focus()
              remove()
            }}
          >
            Löschen
          </button>
        </div>
      </div>
      <BlockView value={item} />
    </div>
  )
}

function Action({
  icon: Icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & Pick<
  ComponentProps<"button">,
  "onClick" | "disabled" | "popoverTarget"
>) {
  return (
    <button type="button" aria-label={label} title={label} {...props}>
      <Icon size={17} aria-hidden="true" />
    </button>
  )
}

function ElementPicker({ onSelect }: { onSelect(item: Item): void }) {
  const id = useId()
  const picker = useRef<HTMLDivElement>(null)
  const anchor = `--worksheet-${id.replaceAll(":", "")}`

  function select(item: Item) {
    picker.current?.hidePopover()
    onSelect(item)
  }

  return (
    <div className={styles.insertion}>
      <button type="button" popoverTarget={id} style={{ anchorName: anchor }}>
        <Plus size={16} aria-hidden="true" /> Element hinzufügen
      </button>
      <div
        ref={picker}
        id={id}
        popover="auto"
        className={styles.picker}
        role="group"
        aria-label="Element auswählen"
        style={{ positionAnchor: anchor }}
      >
        <button type="button" onClick={() => select(RichTextBlock.defaultValue())}>
          Text
        </button>
        <button type="button" onClick={() => select(MultipleChoice.defaultValue())}>
          Multiple Choice
        </button>
      </div>
    </div>
  )
}

function duplicateItem(item: StoredItem): Item {
  const snapshot = item.snapshot()
  if (snapshot.type === "text") return RichTextBlock.createSnapshot({ content: snapshot.content })
  return MultipleChoice.createSnapshot({
    task: snapshot.task,
    options: snapshot.options.map((option) => ({ ...option, id: crypto.randomUUID() })),
  })
}
