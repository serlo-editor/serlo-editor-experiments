import { BlockView } from "@editor/schema"
import { useSyncExternalStore } from "react"

import { EditorContext } from "./context.ts"
import { EditorMode, type Editor } from "./editor.ts"

import styles from "./SerloEditor.module.css"

export function SerloEditor({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision, editor.getRevision)

  return (
    <EditorContext.Provider value={editor}>
      <div className={styles.editor}>
        <BlockView value={editor.content} />
        {editor.checkingEnabled && (
          <div className={styles.checkBar}>
            <label className={styles.checkLabel}>
              <input
                type="checkbox"
                checked={editor.checked}
                disabled={!editor.canCheck}
                onChange={() => editor.checkAnswers()}
              />
              Check answers
            </label>
            <span>
              {editor.attemptsUsed} of {editor.worksheet?.maxAttempts(editor.content)} attempts used
            </span>
            {editor.checked && editor.attemptsRemain && (
              <button type="button" onClick={() => editor.retry()}>
                Try again
              </button>
            )}
          </div>
        )}
        {editor.mode === EditorMode.Answering && !editor.checkingEnabled && editor.worksheet && (
          <span className={styles.srOnly}>Answers are saved without self-checking.</span>
        )}
      </div>
    </EditorContext.Provider>
  )
}
