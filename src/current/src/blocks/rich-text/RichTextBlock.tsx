import { useEditor, EditorMode, ToolbarButton, useToolbar, type ToolbarGroup } from "@editor/editor"

import "prosekit/basic/style.css"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import { isMarkActive, type CommandAction, type Editor as ProseKitEditor } from "prosekit/core"
import { DOMSerializer } from "prosekit/pm/model"
import { useEditorDerivedValue } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextBlock.module.css"

interface MarkButton {
  label: string
  name: string
  icon: LucideIcon
  mark: string
}

interface ListButton {
  label: string
  kind: string
  icon: LucideIcon
}

const markButtons: MarkButton[] = [
  { label: "Fett", name: "toggleBold", icon: Bold, mark: "bold" },
  { label: "Kursiv", name: "toggleItalic", icon: Italic, mark: "italic" },
]

const listButtons: ListButton[] = [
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
    <div className={styles.field}>
      <EditableText handle={handle} />
    </div>
  )
}

function EditableText({ handle }: { handle: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = handle.getEditor()
  const toolbar = useToolbar()

  useLayoutEffect(() => {
    editor.mount(host.current)
    return () => {
      toolbar.deactivate("rich-text", handle.id)
      editor.unmount()
    }
  }, [editor, handle.id, toolbar])

  return (
    <div
      ref={host}
      className={styles.content}
      aria-label="Text"
      onFocus={() => toolbar.activate("rich-text", handle.id, richTextGroups(editor))}
      onBlur={(event) => {
        const sharedToolbar = event.currentTarget
          .closest("[data-serlo-editor]")
          ?.querySelector("[role=toolbar]")
        if (
          !(event.relatedTarget instanceof Node && sharedToolbar?.contains(event.relatedTarget))
        ) {
          toolbar.deactivate("rich-text", handle.id)
        }
      }}
    />
  )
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

function richTextGroups(editor: ProseKitEditor): ToolbarGroup[] {
  return [
    { id: "style", side: "left", items: [{ id: "style", element: <StyleTool editor={editor} /> }] },
    {
      id: "marks",
      side: "left",
      items: markButtons.map((button) => ({
        id: button.name,
        element: <MarkTool editor={editor} button={button} />,
      })),
    },
    {
      id: "lists",
      side: "left",
      items: listButtons.map((button) => ({
        id: button.kind,
        element: <ListTool editor={editor} button={button} />,
      })),
    },
  ]
}

function getEditorState(editor: ProseKitEditor) {
  return editor.state
}

function StyleTool({ editor }: { editor: ProseKitEditor }) {
  useEditorDerivedValue(getEditorState, { editor })
  const heading = isNodeActive(editor, "heading")
  if (
    !editor.mounted ||
    (!getCommand(editor, "setHeading")?.canExec({ level: 1 }) &&
      !getCommand(editor, "setParagraph")?.canExec())
  )
    return null
  return (
    <select
      className={styles.styleSelect}
      aria-label="Textstil"
      value={heading ? "heading" : "paragraph"}
      onChange={(event) => {
        if (event.currentTarget.value === "heading")
          getCommand(editor, "setHeading")?.({ level: 1 })
        else getCommand(editor, "setParagraph")?.()
      }}
    >
      <option value="paragraph">Absatz</option>
      <option value="heading">Überschrift 1</option>
    </select>
  )
}

function MarkTool({ editor, button }: { editor: ProseKitEditor; button: MarkButton }) {
  const state = useEditorDerivedValue(getEditorState, { editor })
  if (!editor.mounted || !getCommand(editor, button.name)?.canExec()) return null
  const Icon = button.icon
  return (
    <ToolbarButton
      icon={<Icon size={20} aria-hidden="true" />}
      label={button.label}
      active={isMarkActive(state, button.mark)}
      onClick={() => getCommand(editor, button.name)?.()}
    />
  )
}

function ListTool({ editor, button }: { editor: ProseKitEditor; button: ListButton }) {
  useEditorDerivedValue(getEditorState, { editor })
  if (!editor.mounted || !getCommand(editor, "toggleList")?.canExec({ kind: button.kind }))
    return null
  const Icon = button.icon
  return (
    <ToolbarButton
      icon={<Icon size={20} aria-hidden="true" />}
      label={button.label}
      active={isNodeActive(editor, "list", { kind: button.kind })}
      onClick={() => getCommand(editor, "toggleList")?.({ kind: button.kind })}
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
