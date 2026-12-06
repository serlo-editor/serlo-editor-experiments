import "prosekit/basic/style.css"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Heading1, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import { isMarkActive, type CommandAction, type Editor as ProseKitEditor } from "prosekit/core"
import { DOMSerializer } from "prosekit/pm/model"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextField.module.css"

const markButtons: { label: string; name: string; icon: LucideIcon; mark: string }[] = [
  { label: "Fett", name: "toggleBold", icon: Bold, mark: "bold" },
  { label: "Kursiv", name: "toggleItalic", icon: Italic, mark: "italic" },
]

const listButtons: { label: string; kind: string; icon: LucideIcon }[] = [
  { label: "Aufzählung", kind: "bullet", icon: List },
  { label: "Nummerierte Liste", kind: "ordered", icon: ListOrdered },
]

export function RichTextField({ value, mode }: { value: StoredRichText; mode: "edit" | "view" }) {
  if (mode === "view") return <ReadOnlyText value={value} />

  return (
    <ProseKit editor={value.getEditor()}>
      <div className={styles.field}>
        <Toolbar />
        <EditableText value={value} />
      </div>
    </ProseKit>
  )
}

function EditableText({ value }: { value: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = value.getEditor()

  useLayoutEffect(() => {
    editor.mount(host.current)
    return () => editor.unmount()
  }, [editor])

  return <div ref={host} className={styles.content} aria-label="Text" />
}

function ReadOnlyText({ value }: { value: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = value.getEditor()
  const content = JSON.stringify(value.snapshot())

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
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      {markButtons
        .filter(({ mark }) => editor.schema.marks[mark])
        .map(({ label, name, icon: Icon, mark }) => (
          <button
            key={mark}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isMarkActive(editor.state, mark)}
            disabled={!editor.mounted || !getCommand(editor, name)?.canExec()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => getCommand(editor, name)?.()}
          >
            <Icon aria-hidden="true" />
          </button>
        ))}
      {editor.schema.nodes.heading && (
        <button
          type="button"
          title="Überschrift"
          aria-label="Überschrift"
          aria-pressed={isNodeActive(editor, "heading")}
          disabled={!editor.mounted || !getCommand(editor, "toggleHeading")?.canExec({ level: 1 })}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => getCommand(editor, "toggleHeading")?.({ level: 1 })}
        >
          <Heading1 aria-hidden="true" />
        </button>
      )}
      {editor.schema.nodes.list &&
        listButtons.map(({ label, kind, icon: Icon }) => (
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
            <Icon aria-hidden="true" />
          </button>
        ))}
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
