import "prosekit/basic/style.css"
import type { StoredRichText } from "@editor/schema/rich-text"
import { Bold, Heading1, Heading2, Italic, List, ListOrdered, type LucideIcon } from "lucide-react"
import {
  elementFromNode,
  type CommandAction,
  type MarkAction,
  type NodeAction,
} from "prosekit/core"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useLayoutEffect, useRef } from "react"

import styles from "./RichTextField.module.css"

export function RichTextField({
  value,
  mode,
  label = "Text bearbeiten",
  autoFocus = false,
}: {
  value: StoredRichText
  mode: "edit" | "view"
  label?: string
  autoFocus?: boolean
}) {
  if (mode === "view") return <ReadOnlyText value={value} />

  return (
    <ProseKit editor={value.getEditor()}>
      <div className={styles.field}>
        <Toolbar />
        <EditableText label={label} autoFocus={autoFocus} />
      </div>
    </ProseKit>
  )
}

function EditableText({ label, autoFocus }: { label: string; autoFocus: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const editor = useProseKitEditor()

  useLayoutEffect(() => {
    editor.mount(host.current)
    if (autoFocus) host.current?.focus()
    return () => editor.unmount()
  }, [editor, autoFocus])

  return (
    <div
      ref={host}
      className={styles.content}
      role="textbox"
      aria-multiline="true"
      aria-label={label}
    />
  )
}

function ReadOnlyText({ value }: { value: StoredRichText }) {
  const host = useRef<HTMLDivElement>(null)
  const { doc } = value.getEditor().state

  useLayoutEffect(() => {
    host.current?.replaceChildren(...elementFromNode(doc).childNodes)
  }, [doc])

  return <div ref={host} className={styles.readOnly} />
}

function Toolbar() {
  const { marks, nodes, commands, mounted }: ToolbarEditor = useProseKitEditor({ update: true })

  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      <div className={styles.toolGroup}>
        {tool("Fett", Bold, marks.bold, commands.toggleBold)}
        {tool("Kursiv", Italic, marks.italic, commands.toggleItalic)}
      </div>
      <div className={styles.toolGroup}>
        {tool("Überschrift 1", Heading1, nodes.heading, commands.toggleHeading, { level: 1 })}
        {tool("Überschrift 2", Heading2, nodes.heading, commands.toggleHeading, { level: 2 })}
      </div>
      <div className={styles.toolGroup}>
        {tool("Nummerierte Liste", ListOrdered, nodes.list, commands.toggleList, {
          kind: "ordered",
        })}
        {tool("Aufzählung", List, nodes.list, commands.toggleList, { kind: "bullet" })}
      </div>
      {tool("Lücke", null, marks.gap, commands.toggleGap)}
    </div>
  )

  function tool(
    label: string,
    Icon: LucideIcon | null,
    action: MarkAction | NodeAction | undefined,
    command: CommandAction | undefined,
    attrs?: { level: number } | { kind: string },
  ) {
    if (!action || !command) return null
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={action.isActive(attrs)}
        disabled={!mounted || !command.canExec(attrs)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => command(attrs)}
      >
        {Icon ? <Icon size={16} aria-hidden="true" /> : label}
      </button>
    )
  }
}

// ProseKit cannot infer which extensions a field's runtime schema enables.
interface ToolbarEditor {
  marks: Partial<Record<string, MarkAction>>
  nodes: Partial<Record<string, NodeAction>>
  commands: Partial<Record<string, CommandAction>>
  mounted: boolean
}
