import { BlockView, type BlockDefinition } from "@editor/schema"
import type { array } from "@editor/schema"
import { useSyncExternalStore } from "react"

import { WorksheetContext } from "./context.ts"
import type { Editor } from "./editor.ts"

import styles from "./SerloEditor.module.css"

/** Renders the block list using the mode and content held by the editor instance. */
export function SerloEditor<Block extends BlockDefinition<string, {}>>({
  editor,
}: {
  editor: Editor<ReturnType<typeof array<Block>>>
}) {
  useSyncExternalStore(editor.subscribe, editor.getRevision, editor.getRevision)

  return (
    <WorksheetContext.Provider value={editor}>
      <div className={styles.editor}>
        {editor.content.map((value) => (
          <BlockView key={value.id} value={value} />
        ))}
      </div>
    </WorksheetContext.Provider>
  )
}
