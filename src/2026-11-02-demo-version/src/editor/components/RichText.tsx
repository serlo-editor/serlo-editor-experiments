import clsx from "clsx"
import { defineKeymap, Priority, withPriority } from "prosekit/core"
import { ProseKit, useEditor } from "prosekit/react"
import { useCallback, useLayoutEffect, useRef } from "react"

import type { RichTextHandle } from "../schema/rich-text"
import { leaveAtEdge } from "./arrow-navigation"
import { Toolbar } from "./Toolbar"

/** Bordered editable area with its own toolbar, which keeps its space while hidden. */
export function RichTextField({
  handle,
  className,
}: {
  handle: RichTextHandle
  className?: string
}) {
  return (
    <ProseKit editor={handle.getEditor()}>
      <div className={clsx("rich-text-field", className)}>
        <Toolbar />
        <div className="rich-text-field__content">
          <RichTextHost />
        </div>
      </div>
    </ProseKit>
  )
}

/** Callbacks for list items, e.g. answers that are added and removed from the keyboard. */
export interface ItemKeys {
  /** replaces Enter in a non-empty editor, e.g. to add the next answer */
  onEnter(): void
  /** Backspace in an empty editor, e.g. to remove the answer */
  onDeleteEmpty(): void
}

export function InlineRichText({ handle, ...keys }: { handle: RichTextHandle } & ItemKeys) {
  return (
    <ProseKit editor={handle.getEditor()}>
      <RichTextHost itemKeys={keys} />
    </ProseKit>
  )
}

function RichTextHost({ itemKeys }: { itemKeys?: ItemKeys }) {
  const editor = useEditor()
  const host = useRef<HTMLElement>(null)
  const setHost = useCallback((element: HTMLElement | null) => {
    host.current = element
  }, [])
  // the keymap is registered once, the latest callbacks are read on key press
  const keys = useRef(itemKeys)
  keys.current = itemKeys
  const inline = itemKeys !== undefined
  const HTMLTag = inline ? "span" : "div"

  useLayoutEffect(() => {
    const removeKeymap = editor.use(
      withPriority(
        defineKeymap({
          ArrowUp: leaveAtEdge(-1),
          ArrowDown: leaveAtEdge(1),
          ...(inline
            ? {
                Enter: (state) => {
                  if (state.doc.textContent.trim()) keys.current?.onEnter()
                  return true
                },
                Backspace: (state) => {
                  if (state.doc.textContent) return false
                  keys.current?.onDeleteEmpty()
                  return true
                },
              }
            : {}),
        }),
        Priority.high,
      ),
    )
    editor.mount(host.current)
    return () => {
      removeKeymap()
      editor.unmount()
    }
  }, [editor, inline])

  return (
    <HTMLTag
      ref={setHost}
      className={inline ? "editor-rich-text editor-rich-text--inline" : "editor-rich-text"}
    />
  )
}
