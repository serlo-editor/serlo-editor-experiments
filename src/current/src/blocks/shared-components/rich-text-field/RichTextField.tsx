import "prosekit/basic/style.css"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Heading1, Heading2, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import {
  elementFromJSON,
  findParentNode,
  isMarkActive,
  type CommandAction,
  type Editor as ProseKitEditor,
} from "prosekit/core"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextField.module.css"

const markButtons: { label: string; name: string; icon: LucideIcon; mark: string }[] = [
  { label: "Fett", name: "toggleBold", icon: Bold, mark: "bold" },
  { label: "Kursiv", name: "toggleItalic", icon: Italic, mark: "italic" },
]

const headingButtons = [
  { label: "Überschrift 1", level: 1, icon: Heading1 },
  { label: "Überschrift 2", level: 2, icon: Heading2 },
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

  return <div ref={host} className={styles.content} aria-label="Text bearbeiten" />
}

function ReadOnlyText({ value }: { value: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = value.getEditor()
  const content = JSON.stringify(value.snapshot())

  useEffect(() => {
    const element = elementFromJSON(JSON.parse(content), { schema: editor.schema })
    host.current?.replaceChildren(...element.childNodes)
  }, [content, editor])

  return <div ref={host} className={styles.readOnly} />
}

function Toolbar() {
  const editor = useProseKitEditor({ update: true })
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      <div className={styles.toolGroup}>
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
      </div>
      {editor.schema.nodes.heading && (
        <div className={styles.toolGroup}>
          {headingButtons.map(({ label, level, icon: Icon }) => (
            <button
              key={level}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={isNodeActive(editor, "heading", { level })}
              disabled={!editor.mounted || !getCommand(editor, "toggleHeading")?.canExec({ level })}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => getCommand(editor, "toggleHeading")?.({ level })}
            >
              <Icon aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {editor.schema.nodes.list && (
        <div className={styles.toolGroup}>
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
              <Icon aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      {editor.schema.marks.gap && (
        <button
          className={styles.gapButton}
          type="button"
          aria-pressed={isMarkActive(editor.state, "gap")}
          disabled={!editor.mounted || !getCommand(editor, "toggleGap")?.canExec()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => getCommand(editor, "toggleGap")?.()}
        >
          Lücke
        </button>
      )}
    </div>
  )
}

function isNodeActive(editor: ProseKitEditor, name: string, attrs: Record<string, unknown> = {}) {
  return !!findParentNode(
    (node) =>
      node.type.name === name &&
      Object.entries(attrs).every(([key, value]) => node.attrs[key] === value),
    editor.state.selection.$from,
  )
}

function getCommand(editor: ProseKitEditor, name: string): CommandAction | undefined {
  const command = editor.commands[name]
  return typeof command === "function" ? command : undefined
}
