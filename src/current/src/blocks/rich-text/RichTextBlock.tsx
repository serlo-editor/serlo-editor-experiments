import { useEditor, EditorMode } from "@editor/editor"

import "prosekit/basic/style.css"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import { isMarkActive, type CommandAction, type Editor as ProseKitEditor } from "prosekit/core"
import { DOMSerializer } from "prosekit/pm/model"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextBlock.module.css"

const markButtons: { label: string; name: string; icon: LucideIcon; mark: string }[] = [
  { label: "Fett", name: "toggleBold", icon: Bold, mark: "bold" },
  { label: "Kursiv", name: "toggleItalic", icon: Italic, mark: "italic" },
]

const listButtons: { label: string; kind: string; icon: LucideIcon }[] = [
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
        <Toolbar />
        <EditableText handle={handle} />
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

function Toolbar() {
  const editor = useProseKitEditor({ update: true })
  const heading = isNodeActive(editor, "heading")
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      <select
        className={styles.styleSelect}
        aria-label="Textstil"
        value={heading ? "heading" : "paragraph"}
        disabled={!editor.mounted}
        onChange={(event) => {
          if (event.currentTarget.value === "heading")
            getCommand(editor, "setHeading")?.({ level: 1 })
          else getCommand(editor, "setParagraph")?.()
        }}
      >
        <option value="paragraph">Absatz</option>
        <option value="heading">Überschrift 1</option>
      </select>
      <div className={styles.buttonGroup}>
        {markButtons.map(({ label, name, icon: Icon, mark }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isMarkActive(editor.state, mark)}
            disabled={!editor.mounted || !getCommand(editor, name)?.canExec()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => getCommand(editor, name)?.()}
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className={styles.buttonGroup}>
        {listButtons.map(({ label, kind, icon: Icon }) => (
          <button
            key={kind}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isNodeActive(editor, "list", { kind })}
            disabled={!editor.mounted || !getCommand(editor, "toggleList")?.canExec({ kind })}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => getCommand(editor, "toggleList")?.({ kind })}
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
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
