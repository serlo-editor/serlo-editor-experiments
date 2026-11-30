import { BlockView } from "@editor/schema"
import { useSyncExternalStore } from "react"

import { EditorContext } from "./context.ts"
import type { Editor } from "./editor.ts"
import { ToolbarProvider } from "./toolbar-context.tsx"
import { Toolbar } from "./Toolbar.tsx"

import styles from "./SerloEditor.module.css"

export function SerloEditor({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)

  return (
    <EditorContext.Provider value={editor}>
      <ToolbarProvider>
        <div className={styles.editor}>
          <Toolbar />
          <BlockView value={editor.content} />
        </div>
      </ToolbarProvider>
    </EditorContext.Provider>
  )
}
