import { Editor, EditorMode, SerloEditor, useEditor } from "@editor/editor"
import { block } from "@editor/schema"
import { useEffect, useState } from "react"

import { ToolbarButton, useToolbar } from "./Toolbar.tsx"

export function NestedAnswering() {
  const editor = useStoryEditor(EditorMode.Answering)
  return (
    <div style={{ width: 290 }}>
      <SerloEditor editor={editor} />
    </div>
  )
}

export function Feedback() {
  const editor = useStoryEditor(EditorMode.GivingFeedback)
  return <SerloEditor editor={editor} />
}

function useStoryEditor(mode: EditorMode) {
  const [editor] = useState(() => new Editor({ schema: fixture, mode }))
  useEffect(() => () => editor.dispose(), [editor])
  return editor
}

const fixture = block({ type: "toolbar-fixture", fields: {}, render: () => <ExerciseTools /> })

function ExerciseTools() {
  const toolbar = useToolbar()
  const [table, setTable] = useState(false)
  useEffect(() => {
    toolbar.activate("exercise", "exercise-1", [
      { id: "exercise", side: "right", items: [{ id: "mode", element: <ModeControl /> }] },
    ])
    return () => toolbar.deactivate("exercise", "exercise-1")
  }, [toolbar])
  return (
    <div>
      <button type="button" onClick={() => setTable(!table)}>
        Toggle table
      </button>
      {table && <TableTools />}
    </div>
  )
}

function ModeControl() {
  const { mode } = useEditor()
  return <span>Mode: {mode}</span>
}

function TableTools() {
  const toolbar = useToolbar()
  useEffect(() => {
    toolbar.activate("table", "table-1", [
      {
        id: "table",
        side: "left",
        items: [
          {
            id: "select",
            element: (
              <select aria-label="Table size">
                <option>2 columns</option>
                <option>3 columns</option>
              </select>
            ),
          },
        ],
      },
      { id: "actions", side: "right", items: [{ id: "toggle", element: <ReactiveControl /> }] },
    ])
    return () => toolbar.deactivate("table", "table-1")
  }, [toolbar])
  return <p>Table active</p>
}

function ReactiveControl() {
  const [active, setActive] = useState(false)
  return (
    <ToolbarButton
      icon="T"
      label="Table option"
      active={active}
      onClick={() => setActive(!active)}
    />
  )
}
