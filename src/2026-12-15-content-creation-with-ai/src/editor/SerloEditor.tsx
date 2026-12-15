import { BlockView } from "@editor/schema/block-view"
import { useSyncExternalStore } from "react"

import { EditorContext } from "./context.ts"
import type { Editor } from "./editor.ts"

import styles from "./SerloEditor.module.css"

export function SerloEditor({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)

  return (
    <EditorContext.Provider value={editor}>
      <div className={styles.editor}>
        <BlockView value={editor.content} />
      </div>
    </EditorContext.Provider>
  )
}
