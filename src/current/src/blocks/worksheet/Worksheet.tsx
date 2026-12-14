import { EditorMode, useEditor } from "@editor/editor"
import { array, block, BlockView, discriminatedUnion } from "@editor/schema"

import { MultipleChoice } from "../multiple-choice/MultipleChoice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { worksheetPolicy } from "./policy.ts"

import styles from "./Worksheet.module.css"

export const Worksheet = block({
  type: "worksheet",
  fields: {
    policy: worksheetPolicy,
    items: array(discriminatedUnion([RichTextBlock, MultipleChoice]), { defaultLength: 0 }),
  },
  render: function WorksheetView({ value }) {
    const { mode } = useEditor()
    const authoring = mode === EditorMode.EditingContent

    return (
      <div className={authoring ? styles.authoring : styles.reading}>
        {value.items.length === 0 && (
          <p className={styles.empty}>Dieses Arbeitsblatt ist noch leer.</p>
        )}
        {value.items.map((item) => (
          <div className={styles.item} key={item.id} data-id={item.id}>
            <BlockView value={item} />
          </div>
        ))}
      </div>
    )
  },
})
