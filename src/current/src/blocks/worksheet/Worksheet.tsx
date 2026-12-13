import { EditorMode, useEditor } from "@editor/editor"
import { array, block, BlockView, discriminatedUnion, type SnapshotOf } from "@editor/schema"

import { MultipleChoice, SingleChoice } from "../choice/Choice.tsx"
import { RichTextBlock } from "../rich-text/RichTextBlock.tsx"
import { attemptLimit } from "./attempt-limit.ts"

import styles from "./Worksheet.module.css"

const item = discriminatedUnion([RichTextBlock, SingleChoice, MultipleChoice])

export const Worksheet = block({
  type: "worksheet",
  fields: { items: array(item, { defaultLength: 0 }), maxAttempts: attemptLimit() },
  render: function WorksheetView({ value }) {
    const editor = useEditor()
    return (
      <div className={styles.worksheet}>
        {editor.mode === EditorMode.EditingContent && (
          <div className={styles.settings}>
            <label>
              Checking attempts
              <select
                value={value.maxAttempts.get() ?? ""}
                onChange={(event) => {
                  const selected = event.currentTarget.value
                  value.maxAttempts.set(
                    selected === "" ? null : selected === "unlimited" ? selected : Number(selected),
                  )
                }}
              >
                <option value="">Checking off</option>
                <option value="unlimited">Unlimited</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.add}>
              <button
                type="button"
                onClick={() => value.items.insert(value.items.length, RichTextBlock.defaultValue())}
              >
                + Rich text
              </button>
              <button
                type="button"
                onClick={() => value.items.insert(value.items.length, SingleChoice.defaultValue())}
              >
                + Single choice
              </button>
              <button
                type="button"
                onClick={() =>
                  value.items.insert(value.items.length, MultipleChoice.defaultValue())
                }
              >
                + Multiple choice
              </button>
            </div>
          </div>
        )}
        <div className={styles.items}>
          {value.items.map((entry, index) => (
            <div key={entry.id} className={styles.item}>
              {editor.mode === EditorMode.EditingContent && (
                <button
                  className={styles.remove}
                  type="button"
                  aria-label={`Item ${index + 1} entfernen`}
                  onClick={() => value.items.remove(index)}
                >
                  ×
                </button>
              )}
              <BlockView value={entry} />
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export const worksheetConfig = {
  items: (content: ReturnType<typeof Worksheet.bind>) => content.items.children(),
  maxAttempts: (content: ReturnType<typeof Worksheet.bind>) =>
    content.maxAttempts.get() ?? undefined,
}

export type WorksheetSnapshot = SnapshotOf<typeof Worksheet>
