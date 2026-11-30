import { useEditor, EditorMode, ToolbarButton, useToolbar, type ToolbarItem } from "@editor/editor"

import "prosekit/basic/style.css"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import {
  defineFocusChangeHandler,
  isMarkActive,
  type CommandAction,
  type Editor as ProseKitEditor,
} from "prosekit/core"
import { DOMSerializer } from "prosekit/pm/model"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextBlock.module.css"

const markButtons = [
  { label: "Fett", name: "toggleBold", icon: Bold, mark: "bold" },
  { label: "Kursiv", name: "toggleItalic", icon: Italic, mark: "italic" },
]

const listButtons = [
  { label: "Aufzählung", kind: "bullet", icon: List },
  { label: "Nummerierte Liste", kind: "ordered", icon: ListOrdered },
]

export const RichTextBlock = block({
  type: "text",
  fields: {
    content: richText({
      definition: richTextDefinition.block({
        marks: { bold: true, italic: true },
        blocks: { paragraph: true, heading: true, orderedList: true, bulletList: true },
      }),
    }),
  },
  render: ({ value }) => <RichTextContent handle={value.content} />,
})

function RichTextContent({ handle }: { handle: StoredRichText }) {
  const { mode } = useEditor()
  if (mode !== EditorMode.EditingContent) return <ReadOnlyText handle={handle} />

  return (
    <ProseKit editor={handle.getEditor()}>
      <div className={styles.field}>
        <EditableText handle={handle} />
        <ContributeToolbar handle={handle} />
      </div>
    </ProseKit>
  )
}

function EditableText({ handle }: { handle: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = handle.getEditor()

  useLayoutEffect(() => {
    editor.mount(host.current)
    return () => editor.unmount()
  }, [editor])

  return <div ref={host} className={styles.content} aria-label="Text" />
}

function ReadOnlyText({ handle }: { handle: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = handle.getEditor()
  const content = JSON.stringify(handle.snapshot())

  useEffect(() => {
    const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(
      editor.schema.nodeFromJSON(JSON.parse(content)).content,
    )
    host.current?.replaceChildren(fragment)
  }, [content, editor])

  return <div ref={host} className={styles.readOnly} />
}

function ContributeToolbar({ handle }: { handle: StoredRichText }) {
  const editor = useProseKitEditor()
  const { activate, clear, toolbarRef } = useToolbar()

  useEffect(() => {
    const owner = handle.id
    const items: ToolbarItem[] = [
      {
        id: "text-style",
        side: "left",
        element: (
          <ProseKit editor={editor}>
            <TextStyleSelect />
          </ProseKit>
        ),
      },
      ...markButtons.map(({ label, name, icon, mark }): ToolbarItem => ({
        id: name,
        side: "left",
        element: (
          <ProseKit editor={editor}>
            <MarkButton label={label} name={name} icon={icon} mark={mark} />
          </ProseKit>
        ),
      })),
      ...listButtons.map(({ label, kind, icon }): ToolbarItem => ({
        id: kind,
        side: "left",
        element: (
          <ProseKit editor={editor}>
            <ListButton label={label} kind={kind} icon={icon} />
          </ProseKit>
        ),
      })),
    ]
    const unsubscribe = editor.use(
      defineFocusChangeHandler((focused) => {
        if (focused) activate(owner, items)
        else
          queueMicrotask(() => {
            if (!toolbarRef.current?.contains(document.activeElement)) clear(owner)
          })
      }),
    )
    return () => {
      unsubscribe()
      clear(owner)
    }
  }, [editor, handle.id, activate, clear, toolbarRef])
  return null
}

function TextStyleSelect() {
  const editor = useProseKitEditor({ update: true })
  const heading = isNodeActive(editor, "heading")
  const setHeading = getCommand(editor, "setHeading")
  const setParagraph = getCommand(editor, "setParagraph")
  if (!editor.mounted || !(heading ? setParagraph?.canExec() : setHeading?.canExec({ level: 1 })))
    return null
  return (
    <select
      className={styles.styleSelect}
      aria-label="Textstil"
      value={heading ? "heading" : "paragraph"}
      onChange={(event) => {
        if (event.currentTarget.value === "heading") setHeading?.({ level: 1 })
        else setParagraph?.()
      }}
    >
      <option value="paragraph">Absatz</option>
      <option value="heading">Überschrift 1</option>
    </select>
  )
}

function MarkButton({
  label,
  name,
  icon: Icon,
  mark,
}: {
  label: string
  name: string
  icon: LucideIcon
  mark: string
}) {
  const editor = useProseKitEditor({ update: true })
  const command = getCommand(editor, name)
  if (!editor.mounted || !command?.canExec()) return null
  return (
    <ToolbarButton
      icon={<Icon size={20} strokeWidth={2} aria-hidden="true" />}
      label={label}
      active={isMarkActive(editor.state, mark)}
      onClick={() => command()}
    />
  )
}

function ListButton({
  label,
  kind,
  icon: Icon,
}: {
  label: string
  kind: string
  icon: LucideIcon
}) {
  const editor = useProseKitEditor({ update: true })
  const command = getCommand(editor, "toggleList")
  if (!editor.mounted || !command?.canExec({ kind })) return null
  return (
    <ToolbarButton
      icon={<Icon size={20} strokeWidth={2} aria-hidden="true" />}
      label={label}
      active={isNodeActive(editor, "list", { kind })}
      onClick={() => command({ kind })}
    />
  )
}

function isNodeActive(editor: ProseKitEditor, name: string, attrs: Record<string, string> = {}) {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth >= 0; depth--) {
    const node = $from.node(depth)
    if (
      node.type.name === name &&
      Object.entries(attrs).every(([key, value]) => node.attrs[key] === value)
    ) {
      return true
    }
  }
  return false
}

function getCommand(editor: ProseKitEditor, name: string): CommandAction | undefined {
  const command = editor.commands[name]
  return typeof command === "function" ? command : undefined
}
