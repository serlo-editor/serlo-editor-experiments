import { block, BlockView, type StoredValueOf } from "@editor/schema"
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, type LucideIcon } from "lucide-react"
import {
  Fragment,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import { Arrangement } from "../arrangement/Arrangement.tsx"
import type { ElementSnapshot, StoredElement } from "../arrangement/element.ts"
import { arrangementPolicy } from "../arrangement/policy.ts"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { duplicateGapText } from "../shared-components/rich-text-field/definition.ts"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { WorksheetAssistantContext } from "./authoring-assistant.ts"
import { worksheetItems } from "./items.ts"

import styles from "./Worksheet.module.css"

export const Worksheet = block({
  type: "worksheet",
  fields: { policy: arrangementPolicy, items: worksheetItems },
  render: function WorksheetView({ value }): ReactNode {
    const children = value.items.children()
    const assistant = useContext(WorksheetAssistantContext)
    return (
      <Arrangement
        schema={Worksheet}
        snapshot={value.snapshot}
        items={children}
        policy={value.policy}
        authoring={<Authoring items={value.items} children={children} />}
        showPreview={!assistant}
        emptyReading={<p className={styles.empty}>Dieses Arbeitsblatt ist noch leer.</p>}
      />
    )
  },
})

function Authoring({
  items,
  children,
}: {
  items: StoredValueOf<typeof worksheetItems>
  children: readonly StoredElement[]
}) {
  const [focusId, setFocusId] = useState<string>()
  const assistant = useContext(WorksheetAssistantContext)

  function insert(beforeId: string | undefined, item: ElementSnapshot) {
    items.insert(beforeId, item)
    setFocusId(item.id)
  }

  return (
    <>
      {children.length === 0 && (
        <p className={styles.emptyAuthoring}>
          Dein Arbeitsblatt ist leer. Füge einen Text oder eine Aufgabe hinzu.
        </p>
      )}
      {children.map((item, index) => (
        <Fragment key={item.id}>
          <ElementPicker
            onSelect={(child) => insert(item.id, child)}
            addWithAI={assistant && (() => assistant({ kind: "insert", beforeId: item.id }))}
          />
          <WorksheetCard
            item={item}
            editWithAI={assistant && (() => assistant({ kind: "replace", id: item.id }))}
            focus={item.id === focusId}
            moveUp={index > 0 ? () => items.move(item.id, -1) : undefined}
            moveDown={index < children.length - 1 ? () => items.move(item.id, 1) : undefined}
            duplicate={() => insert(children[index + 1]?.id, duplicateItem(item))}
            remove={() => items.remove(item.id)}
          />
        </Fragment>
      ))}
      <ElementPicker
        onSelect={(child) => insert(undefined, child)}
        addWithAI={assistant && (() => assistant({ kind: "insert" }))}
      />
    </>
  )
}

function WorksheetCard({
  item,
  focus,
  moveUp,
  moveDown,
  duplicate,
  remove,
  editWithAI,
}: {
  item: StoredElement
  editWithAI: (() => void) | null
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
        {editWithAI && (
          <button type="button" onClick={editWithAI}>
            Mit KI ändern
          </button>
        )}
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

function ElementPicker({
  onSelect,
  addWithAI,
}: {
  onSelect(item: ElementSnapshot): void
  addWithAI: (() => void) | null
}) {
  const id = useId()
  const picker = useRef<HTMLDivElement>(null)
  const anchor = `--worksheet-${id.replaceAll(":", "")}`

  function select(item: ElementSnapshot) {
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
        {addWithAI && (
          <button
            type="button"
            onClick={() => {
              picker.current?.hidePopover()
              addWithAI()
            }}
          >
            Mit KI hinzufügen
          </button>
        )}
        <button type="button" onClick={() => select(RichTextBlock.defaultValue())}>
          Text
        </button>
        <button type="button" onClick={() => select(MultipleChoice.defaultValue())}>
          Multiple Choice
        </button>
        <button type="button" onClick={() => select(SingleChoice.defaultValue())}>
          Single Choice
        </button>
        <button type="button" onClick={() => select(FillInTheBlank.defaultValue())}>
          Lückentext
        </button>
      </div>
    </div>
  )
}

function duplicateItem(item: StoredElement): ElementSnapshot {
  const snapshot = item.snapshot()
  if (snapshot.type === "text") return RichTextBlock.createSnapshot({ content: snapshot.content })
  if (snapshot.type === "fill-in-the-blank") {
    return FillInTheBlank.createSnapshot({ content: duplicateGapText(snapshot.content) })
  }
  const choice = snapshot.type === "single-choice" ? SingleChoice : MultipleChoice
  return choice.createSnapshot({
    task: snapshot.task,
    options: snapshot.options.map((option) => ({ ...option, id: crypto.randomUUID() })),
  })
}
