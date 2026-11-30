import { RichTextBlock } from "@editor/blocks"
import { BlockView, array, block } from "@editor/schema"
import { Settings } from "lucide-react"
import { useEffect, useState } from "react"

import { Editor, EditorMode } from "./editor.ts"
import { SerloEditor } from "./SerloEditor.tsx"
import { useToolbar } from "./toolbar-context.tsx"
import { ToolbarButton } from "./ToolbarButton.tsx"

const DemoBlock = block({
  type: "toolbar-demo",
  fields: {},
  render: ({ value }) => <DemoContent owner={value.id} />,
})

function DemoContent({ owner }: { owner: string }) {
  const { activate, clear, toolbarRef } = useToolbar()
  const [count, setCount] = useState(0)
  const [choice, setChoice] = useState("one")
  useEffect(() => () => clear(owner), [clear, owner])
  return (
    <button
      type="button"
      onFocus={() =>
        activate(owner, [
          {
            id: "choice",
            side: "left",
            element: (
              <select
                aria-label="Choice"
                defaultValue={choice}
                onChange={(event) => setChoice(event.target.value)}
              >
                <option value="one">One</option>
                <option value="two">Two</option>
              </select>
            ),
          },
          { id: "unavailable", side: "left", element: null },
          {
            id: "settings",
            side: "right",
            element: (
              <ToolbarButton
                icon={<Settings size={20} />}
                label="Settings"
                onClick={() => setCount((n) => n + 1)}
              />
            ),
          },
        ])
      }
      onBlur={() =>
        queueMicrotask(() => {
          if (!toolbarRef.current?.contains(document.activeElement)) clear(owner)
        })
      }
    >
      Select non-ProseMirror block: {count} ({choice})
    </button>
  )
}

function DemoEditor({ mode = EditorMode.EditingContent }: { mode?: EditorMode }) {
  const [editor] = useState(() => new Editor({ schema: DemoBlock, mode }))
  useEffect(() => () => editor.dispose(), [editor])
  return <SerloEditor editor={editor} />
}

export function NonProseMirror() {
  return <DemoEditor mode={EditorMode.Answering} />
}

export function ModeChanges() {
  const [editor] = useState(() => new Editor({ schema: DemoBlock }))
  useEffect(() => () => editor.dispose(), [editor])
  return (
    <>
      <button type="button" onClick={() => editor.setMode(EditorMode.GivingFeedback)}>
        Feedback mode
      </button>
      <button type="button" onClick={() => editor.setMode(EditorMode.EditingContent)}>
        Editing mode
      </button>
      <SerloEditor editor={editor} />
    </>
  )
}

const TwoTexts = block({
  type: "two-texts",
  fields: { texts: array(RichTextBlock) },
  render: ({ value }) => (
    <div>
      {value.texts.map((text) => (
        <BlockView key={text.id} value={text} />
      ))}
    </div>
  ),
})

export function TwoRichTextBlocks() {
  const [editor] = useState(
    () =>
      new Editor({
        schema: TwoTexts,
        initialContent: TwoTexts.createSnapshot({
          texts: [
            RichTextBlock.createSnapshot({
              content: {
                type: "doc",
                content: [{ type: "paragraph", content: [{ type: "text", text: "First editor" }] }],
              },
            }),
            RichTextBlock.createSnapshot({
              content: {
                type: "doc",
                content: [
                  { type: "paragraph", content: [{ type: "text", text: "Second editor" }] },
                ],
              },
            }),
          ],
        }),
      }),
  )
  useEffect(() => () => editor.dispose(), [editor])
  return <SerloEditor editor={editor} />
}

export function RichTextModeChanges() {
  const [editor] = useState(() => new Editor({ schema: RichTextBlock }))
  useEffect(() => () => editor.dispose(), [editor])
  return (
    <>
      <button type="button" onClick={() => editor.setMode(EditorMode.Answering)}>
        Answering mode
      </button>
      <button type="button" onClick={() => editor.setMode(EditorMode.EditingContent)}>
        Editing mode
      </button>
      <SerloEditor editor={editor} />
    </>
  )
}

const RemovableBlocks = block({
  type: "removable-blocks",
  fields: { parts: array(DemoBlock, { defaultLength: 2 }) },
  render: ({ value }) => {
    const [visible, setVisible] = useState<[boolean, boolean]>([true, true])
    return (
      <div>
        <button type="button" onClick={() => setVisible((current) => [false, current[1]])}>
          Remove first
        </button>
        <button type="button" onClick={() => setVisible(([first]) => [first, false])}>
          Remove second
        </button>
        {value.parts.map((part, index) =>
          visible[index] ? <BlockView key={part.id} value={part} /> : null,
        )}
      </div>
    )
  },
})

export function UnmountContributors() {
  const [editor] = useState(() => new Editor({ schema: RemovableBlocks }))
  useEffect(() => () => editor.dispose(), [editor])
  return <SerloEditor editor={editor} />
}

export function IndependentEditors() {
  return (
    <>
      <DemoEditor />
      <DemoEditor />
    </>
  )
}
