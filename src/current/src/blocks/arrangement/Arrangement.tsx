import { Editor, EditorContext, EditorMode, useEditor } from "@editor/editor"
import {
  BlockView,
  type BlockDefinition,
  type SnapshotOf,
  type StoredBlock,
  type StoredValueOf,
} from "@editor/schema"
import {
  createElement,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"

import { InteractiveVideo } from "../interactive-video/InteractiveVideo.tsx"
import { SelectedMark } from "../interactive-video/selected-mark-context.ts"
import { SyncedEditorPreview } from "../shared-components/synced-editor-preview"
import type { StoredElement } from "./element.ts"
import { exerciseBlockSchema, type StoredExerciseBlock } from "./exercises.ts"
import { canCheckPractice, checkPractice, isExhausted } from "./interaction.ts"
import type { arrangementPolicy } from "./policy.ts"
import { PolicyField } from "./PolicyField.tsx"
import { PracticeRetries } from "./practice-context.ts"
import { PracticeFooter } from "./PracticeFooter.tsx"
import { arrangementAnswers, arrangementFeedbacks } from "./responses.ts"

import styles from "./Arrangement.module.css"

type PreviewProps<Root extends BlockDefinition> = {
  schema: Root
  snapshot: () => NoInfer<SnapshotOf<Root>>
}

export function Arrangement<Root extends BlockDefinition>({
  schema,
  snapshot,
  items,
  policy,
  authoring,
  emptyReading,
}: PreviewProps<Root> & {
  items: readonly StoredElement[]
  policy: StoredValueOf<typeof arrangementPolicy>
  authoring: ReactNode
  emptyReading?: ReactNode
}) {
  const { mode } = useEditor()
  const [selected, setSelected] = useState<{ id: string }>()
  const selectedMark = useMemo(() => ({ selected, setSelected }), [selected])
  const exercises = items.filter(exerciseBlockSchema.is)
  const hasInteractiveItems = exercises.length > 0 || items.some(InteractiveVideo.is)
  if (mode === EditorMode.EditingContent) {
    return (
      <div className={styles.workspace} data-story-fit>
        <SelectedMark value={selectedMark}>
          <SyncedEditorPreview>
            <div className={styles.authoring}>
              {authoring}
              {hasInteractiveItems && <PolicyField policy={policy} />}
            </div>
            <Preview schema={schema} snapshot={snapshot} />
          </SyncedEditorPreview>
        </SelectedMark>
      </div>
    )
  }

  if (mode === EditorMode.Answering && hasInteractiveItems) {
    const value = policy.snapshot()
    if (value.type === "practice") {
      return <Practice items={items} exercises={exercises} retries={value.retries} />
    }
  }
  return <Reading items={items} empty={emptyReading} />
}

function Preview<Root extends BlockDefinition>({ schema, snapshot }: PreviewProps<Root>) {
  const content = snapshot()
  const contentKey = JSON.stringify(content)
  const [preview, setPreview] = useState<{ editor: Editor; contentKey: string } | null>(null)
  const replacePreview = useEffectEvent((contentKey: string) => {
    const editor = new Editor({
      schema,
      mode: EditorMode.Answering,
      answersSchema: arrangementAnswers,
      feedbacksSchema: arrangementFeedbacks,
      initialSnapshot: { content, answers: {}, feedbacks: {}, attempts: {} },
    })
    setPreview({ editor, contentKey })
    return () => editor.dispose()
  })

  // Keep the old DOM mounted while authoring autofocus runs, then swap in the new attempt.
  useLayoutEffect(() => replacePreview(contentKey), [schema, contentKey])

  return preview && <PreviewContent key={preview.contentKey} editor={preview.editor} />
}

function PreviewContent({ editor }: { editor: Editor }) {
  useSyncExternalStore(editor.subscribe, editor.getRevision)
  return (
    <EditorContext.Provider value={editor}>
      <BlockView value={editor.content} />
    </EditorContext.Provider>
  )
}

function Practice({
  items,
  exercises,
  retries,
}: {
  items: readonly StoredElement[]
  exercises: readonly StoredExerciseBlock[]
  retries: Parameters<typeof isExhausted>[1]
}) {
  const editor = useEditor()
  const [phase, setPhase] = useState<"answering" | "reviewing" | "failed">("answering")
  const reviewing = phase === "reviewing"
  const check = { items: exercises, editor, retries }
  const exhausted = new Set<string>()
  for (const { id } of exercises) {
    if (isExhausted(editor.attempts.get(id)?.get() ?? 0, retries)) exhausted.add(id)
  }
  const hasAutomaticExercises = exercises.some(({ definition }) => definition.supportsEvaluation)

  function act() {
    if (reviewing) {
      setPhase("answering")
      return
    }
    try {
      if (checkPractice(check)) setPhase("reviewing")
    } catch {
      setPhase("failed")
    }
  }

  return (
    <PracticeRetries.Provider value={retries}>
      <Reading items={items} reviewing={reviewing} exhausted={exhausted}>
        {hasAutomaticExercises && (
          <PracticeFooter
            phase={phase}
            canCheck={!reviewing && canCheckPractice(check)}
            canEdit={exhausted.size < exercises.length}
            onAction={act}
          />
        )}
      </Reading>
    </PracticeRetries.Provider>
  )
}

function Reading({
  items,
  reviewing = false,
  exhausted,
  empty,
  children,
}: {
  items: readonly StoredBlock<string, {}>[]
  reviewing?: boolean
  exhausted?: ReadonlySet<string>
  empty?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className={styles.reading}>
      {items.length === 0 && empty}
      {items.map((item) => {
        const props = { value: item, review: reviewing || exhausted?.has(item.id) }
        return (
          <div className={styles.item} key={item.id} data-id={item.id}>
            {createElement(item.definition.render, props)}
          </div>
        )
      })}
      {children}
    </div>
  )
}
