import { useEditor, EditorMode } from "@editor/editor"

import "prosekit/basic/style.css"
import { richTextDefinition } from "@editor/rich-text"
import { block, richText } from "@editor/schema"
import type { StoredRichText } from "@editor/schema/rich-text"
import { isMarkActive, type CommandAction, type Editor as ProseKitEditor } from "prosekit/core"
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
        {[
          { label: "Fett", name: "toggleBold", icon: "B", mark: "bold" },
          { label: "Kursiv", name: "toggleItalic", icon: "I", mark: "italic" },
        ].map(({ label, name, icon, mark }) => (
          <button
            key={label}
            className={styles[mark]}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={isMarkActive(editor.state, mark)}
            disabled={!editor.mounted || !getCommand(editor, name)?.canExec()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => getCommand(editor, name)?.()}
          >
            {icon}
          </button>
        ))}
      </div>
      <div className={styles.buttonGroup}>
        {[
          { label: "Aufzählung", kind: "bullet" },
          { label: "Nummerierte Liste", kind: "ordered" },
        ].map(({ label, kind }) => (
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
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              {kind === "bullet" ? (
                <>
                  <circle cx="3" cy="5" r="1" fill="currentColor" />
                  <circle cx="3" cy="12" r="1" fill="currentColor" />
                  <circle cx="3" cy="19" r="1" fill="currentColor" />
                </>
              ) : (
                <>
                  <text x="0" y="8" fill="currentColor" stroke="none" fontSize="9">
                    1
                  </text>
                  <text x="0" y="15" fill="currentColor" stroke="none" fontSize="9">
                    2
                  </text>
                  <text x="0" y="22" fill="currentColor" stroke="none" fontSize="9">
                    3
                  </text>
                </>
              )}
              <path d="M8 5h15M8 12h15M8 19h15" />
            </svg>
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
