import type { RichTextJSON } from "@editor/rich-text"
import type { StoredRichText } from "@editor/schema/rich-text.ts"
import { Bold, Italic } from "lucide-react"
import { toggleMark } from "prosekit/pm/commands"

import "prosekit/pm/view/style/prosemirror.css"
import { useLayoutEffect, useRef, type ReactNode } from "react"

import styles from "./RichText.module.css"

export function RichTextField({
  value,
  label,
  focus,
}: {
  value: StoredRichText
  label: string
  focus: boolean
}) {
  const mount = useRef<HTMLDivElement>(null)
  const editor = value.getEditor()
  useLayoutEffect(() => {
    const element = mount.current
    if (!element) return
    editor.mount(element)
    editor.view.dom.setAttribute("role", "textbox")
    editor.view.dom.setAttribute("aria-multiline", "true")
    editor.view.dom.setAttribute("aria-placeholder", "Kompetenz formulieren …")
    return () => editor.unmount()
  }, [editor])
  useLayoutEffect(() => {
    editor.view.dom.setAttribute("aria-label", label)
  }, [editor, label])
  useLayoutEffect(() => {
    if (focus) editor.focus()
  }, [editor, focus])

  const format = (name: "bold" | "italic") => {
    const view = editor.view
    const mark = view.state.schema.marks[name]
    if (mark) toggleMark(mark)(view.state, view.dispatch, view)
    view.focus()
  }
  return (
    <div className={styles.field} data-empty={!editor.state.doc.textContent || undefined}>
      <div className={styles.mount} ref={mount} />
      <div className={styles.toolbar} role="group" aria-label="Textformatierung">
        <button
          type="button"
          title="Fett"
          aria-label="Fett"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => format("bold")}
        >
          <Bold size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          title="Kursiv"
          aria-label="Kursiv"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => format("italic")}
        >
          <Italic size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function StaticRichText({ value }: { value: RichTextJSON }) {
  return value.content?.map((node, index) => (
    <p key={index}>
      {node.content?.map((inline, key) => {
        let content: ReactNode = inline.text
        for (const mark of inline.marks ?? []) {
          if (mark.type === "bold") content = <strong>{content}</strong>
          if (mark.type === "italic") content = <em>{content}</em>
        }
        return <span key={key}>{content}</span>
      })}
    </p>
  ))
}
