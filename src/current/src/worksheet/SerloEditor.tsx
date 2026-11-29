import { BlockView, type BlockDefinition } from "@editor/schema"
import type { array } from "@editor/schema"
import { useSyncExternalStore } from "react"

import { EditorContext } from "./context.ts"
import type { Editor } from "./editor.ts"

import styles from "./SerloEditor.module.css"

export function SerloEditor<Block extends BlockDefinition<string, {}>>({
  editor,
}: {
  editor: Editor<Block>
}) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)

  return (
    <EditorContext.Provider value={editor}>
      <div className={styles.editor}>
        <BlockView value={editor.content} />
      </div>
    </EditorContext.Provider>
  )
}
