import { Editor, EditorMode, SerloEditor, type EditorOptions } from "@editor/editor"
import type { AnySchema, BlockDefinition } from "@editor/schema"
import { ChevronDown } from "lucide-react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { DeviceFrame } from "../blocks/shared-components/device-frame/DeviceFrame.tsx"

import styles from "./editor-story.module.css"

const modeLabels = {
  [EditorMode.EditingContent]: "Authoring",
  [EditorMode.Answering]: "Answering",
  [EditorMode.GivingFeedback]: "Giving feedback",
  [EditorMode.ViewingFeedback]: "Viewing feedback",
} satisfies Record<EditorMode, string>

/** Alt/Option + 1–4 selects the mode at that position. */
const modes = [
  EditorMode.EditingContent,
  EditorMode.GivingFeedback,
  EditorMode.Answering,
  EditorMode.ViewingFeedback,
]

export function createEditorStory<
  Schema extends BlockDefinition,
  Answers extends AnySchema,
  Feedbacks extends AnySchema,
>(options: EditorOptions<Schema, Answers, Feedbacks>) {
  return function EditorStory() {
    const [editor, setEditor] = useState<Editor | null>(null)

    useEffect(() => {
      const next = new Editor(options)
      setEditor(next)
      return () => next.dispose()
    }, [])

    return editor ? (
      <>
        <StoryModeSelect editor={editor} />
        <StoryContent editor={editor} />
      </>
    ) : null
  }
}

/** Learner modes are shown on a phone, like the preview beside the authoring view. */
function StoryContent({ editor }: { editor: Editor }) {
  const mode = useSyncExternalStore(editor.subscribe, () => editor.mode)
  const content = <SerloEditor editor={editor} />

  if (mode === EditorMode.Answering || mode === EditorMode.ViewingFeedback) {
    return (
      <div data-editor-story-content className={styles.learnerPane}>
        <DeviceFrame>
          <div className={styles.learnerContent}>{content}</div>
        </DeviceFrame>
      </div>
    )
  }
  return (
    <div
      data-editor-story-content
      className={mode === EditorMode.GivingFeedback ? styles.reviewPane : undefined}
    >
      {content}
    </div>
  )
}

function StoryModeSelect({ editor }: { editor: Editor }) {
  const mode = useSyncExternalStore(editor.subscribe, () => editor.mode)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      // Option changes `key` on macOS, so match the physical key.
      const next = modes.find((_, index) => event.code === `Digit${index + 1}`)
      if (!next) return
      event.preventDefault()
      event.stopPropagation()
      if (next !== mode) editor.setMode(next)
    }
    window.addEventListener("keydown", onKeyDown, { capture: true })
    return () => window.removeEventListener("keydown", onKeyDown, { capture: true })
  }, [editor, mode])

  const select = (
    <span className={styles.mode}>
      <select
        aria-label="Story mode"
        data-story-mode
        value={mode}
        onChange={(event) => editor.setMode(event.currentTarget.value as EditorMode)}
      >
        {modes.map((value) => (
          <option key={value} value={value}>
            {modeLabels[value]}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" size={16} />
    </span>
  )

  // The standalone preview has no title bar, so the select stays above the story there.
  const titleBar = document.getElementById("story-title-bar")
  return titleBar ? createPortal(select, titleBar) : select
}
