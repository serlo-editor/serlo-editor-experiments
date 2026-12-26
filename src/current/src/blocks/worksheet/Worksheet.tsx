import {
  blockFromModel,
  BlockModel,
  BlockView,
  type SnapshotOf,
  type StoredValueOf,
} from "@editor/schema"
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, type LucideIcon } from "lucide-react"
import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"

import { Arrangement } from "../arrangement/Arrangement.tsx"
import type { ElementSnapshot, StoredElement } from "../arrangement/element.ts"
import type { exerciseBlockSchema } from "../arrangement/exercises.ts"
import { arrangementPolicy } from "../arrangement/policy.ts"
import { DragAndDropBlanks } from "../drag-and-drop-blanks/DragAndDropBlanks.tsx"
import { FillInTheBlank } from "../fill-in-the-blank/FillInTheBlank.tsx"
import { FreeText } from "../free-text/FreeText.tsx"
import { ImageDragAndDrop } from "../image-drag-and-drop/ImageDragAndDrop.tsx"
import { InteractiveVideo } from "../interactive-video/InteractiveVideo.tsx"
import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { duplicateGapText } from "../shared-components/rich-text-field/definition.ts"
import { SingleChoice } from "../single-choice/SingleChoice.tsx"
import { TextInput } from "../text-input/TextInput.tsx"
import { worksheetItems } from "./items.ts"

import styles from "./Worksheet.module.css"

const WorksheetModel = BlockModel("worksheet", { policy: arrangementPolicy, items: worksheetItems })

export const Worksheet = blockFromModel(
  WorksheetModel,
  function WorksheetView({ value }): ReactNode {
    const children = value.items.children()
    return (
      <div className={styles.worksheet}>
        <Arrangement
          schema={Worksheet}
          snapshot={value.snapshot}
          items={children}
          policy={value.policy}
          authoring={<Authoring items={value.items} children={children} />}
          emptyReading={<p className={styles.empty}>Dieses Arbeitsblatt ist noch leer.</p>}
        />
      </div>
    )
  },
)

function Authoring({
  items,
  children,
}: {
  items: StoredValueOf<typeof worksheetItems>
  children: readonly StoredElement[]
}) {
  const [focusId, setFocusId] = useState<string>()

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
}: {
  item: StoredElement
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

function ElementPicker({ onSelect }: { onSelect(item: ElementSnapshot): void }) {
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
        <button type="button" onClick={() => select(DragAndDropBlanks.defaultValue())}>
          Lückentext (Drag & Drop)
        </button>
        <button type="button" onClick={() => select(TextInput.defaultValue())}>
          Texteingabe
        </button>
        <button type="button" onClick={() => select(FreeText.defaultValue())}>
          Freitext
        </button>
        <button type="button" onClick={() => select(ImageDragAndDrop.defaultValue())}>
          Drag & Drop Bild
        </button>
        <button type="button" onClick={() => select(InteractiveVideo.defaultValue())}>
          Interaktives Video
        </button>
      </div>
    </div>
  )
}

function duplicateItem(item: StoredElement): ElementSnapshot {
  const snapshot = item.snapshot()
  if (snapshot.type === "text") return RichTextBlock.createSnapshot({ content: snapshot.content })
  if (snapshot.type === "interactive-video") {
    return InteractiveVideo.createSnapshot({
      src: snapshot.src,
      marks: snapshot.marks.map((mark) => ({ ...mark, child: duplicateLeaf(mark.child) })),
    })
  }
  return duplicateLeaf(snapshot)
}

function duplicateLeaf(
  snapshot: SnapshotOf<typeof exerciseBlockSchema>,
): SnapshotOf<typeof exerciseBlockSchema> {
  if (snapshot.type === "fill-in-the-blank") {
    return FillInTheBlank.createSnapshot({ content: duplicateGapText(snapshot.content) })
  }
  if (snapshot.type === "drag-and-drop-blanks") {
    return DragAndDropBlanks.createSnapshot({
      content: duplicateGapText(snapshot.content),
      distractors: snapshot.distractors.map(({ text }) => ({ id: crypto.randomUUID(), text })),
    })
  }
  if (snapshot.type === "image-drag-and-drop") {
    return ImageDragAndDrop.createSnapshot({
      task: snapshot.task,
      image: snapshot.image,
      zonesVisible: snapshot.zonesVisible,
      zones: snapshot.zones.map((zone) => ({
        ...zone,
        id: crypto.randomUUID(),
        answers: zone.answers.map(({ text }) => ({ id: crypto.randomUUID(), text })),
      })),
      distractors: snapshot.distractors.map(({ text }) => ({ id: crypto.randomUUID(), text })),
    })
  }
  if (snapshot.type === "text-input") {
    return TextInput.createSnapshot({ task: snapshot.task, answers: snapshot.answers })
  }
  if (snapshot.type === "free-text") {
    return FreeText.createSnapshot({ task: snapshot.task, minLength: snapshot.minLength })
  }
  const choice = snapshot.type === "single-choice" ? SingleChoice : MultipleChoice
  return choice.createSnapshot({
    task: snapshot.task,
    options: snapshot.options.map((option) => ({ ...option, id: crypto.randomUUID() })),
  })
}
