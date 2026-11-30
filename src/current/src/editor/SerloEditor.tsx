import { BlockView } from "@editor/schema"
import { useMemo, useSyncExternalStore } from "react"

import { EditorContext } from "./context.ts"
import type { Editor } from "./editor.ts"
import { createToolbarController, Toolbar, ToolbarContext } from "./toolbar/Toolbar.tsx"

import styles from "./SerloEditor.module.css"

export function SerloEditor({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)

  // Using EditorContents with key to `editor.mode` ensures that the editor is
  // re-rendered when the mode changes, which is necessary to reset the state
  // of the editor and its toolbar.
  return <EditorContents key={editor.mode} editor={editor} />
}

function EditorContents({ editor }: { editor: Editor }) {
  const controller = useMemo(createToolbarController, [editor])

  return (
    <EditorContext.Provider value={editor}>
      <ToolbarContext.Provider value={controller}>
        <div
          data-serlo-editor
          className={styles.editor}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) controller.clear()
          }}
        >
          <Toolbar controller={controller} />
          <BlockView value={editor.content} />
        </div>
      </ToolbarContext.Provider>
    </EditorContext.Provider>
  )
}
