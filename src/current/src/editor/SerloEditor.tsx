import { BlockView } from "@editor/schema"

import { EditorContext } from "./context.ts"
import type { Editor } from "./editor.ts"
import { useEditorRevision } from "./use-editor-revision.ts"

import styles from "./SerloEditor.module.css"

export function SerloEditor({ editor }: { editor: Editor }) {
  useEditorRevision(editor)

  return (
    <EditorContext.Provider value={editor}>
      <div className={styles.editor}>
        <BlockView value={editor.content} />
      </div>
    </EditorContext.Provider>
  )
}
