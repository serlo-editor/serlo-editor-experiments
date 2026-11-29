import { richTextDefinition } from "@editor/rich-text"

import "prosekit/basic/style.css"
import { block, richText } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import { useEditor } from "@editor/worksheet/context"
import { WorksheetMode } from "@editor/worksheet/worksheet"
import { type CommandAction, type Editor as ProseKitEditor } from "prosekit/core"
import { DOMSerializer } from "prosekit/pm/model"
import { ProseKit, useEditor as useProseKitEditor } from "prosekit/react"
import { useEffect, useLayoutEffect, useRef } from "react"

import styles from "./RichTextBlock.module.css"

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
  if (mode !== WorksheetMode.EditingContent) return <ReadOnlyText handle={handle} />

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
  const editor = useProseKitEditor()
  return (
    <div className={styles.toolbar} role="toolbar" aria-label="Formatierung">
      {[
        { label: "Fett", name: "toggleBold" },
        { label: "Kursiv", name: "toggleItalic" },
        { label: "Überschrift", name: "toggleHeading", args: { level: 1 } },
        { label: "Aufzählung", name: "toggleList", args: { kind: "bullet" } },
        { label: "Nummerierte Liste", name: "toggleList", args: { kind: "ordered" } },
      ].map(({ label, name, args }) => (
        <button
          key={label}
          type="button"
          disabled={!editor.mounted || !getCommand(editor, name)?.canExec(args)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => getCommand(editor, name)?.(args)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function getCommand(editor: ProseKitEditor, name: string): CommandAction | undefined {
  const command = editor.commands[name]
  return typeof command === "function" ? command : undefined
}
