# 11 · Practice in SyncedEditorPreview

Decision: [§7–8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/shared-components/synced-editor-preview/SyncedEditorPreview.tsx` and its gallery story/browser spec. Use this component as the integration point for the real worksheet in a disposable in-memory editor initialized from authored content only. Mount the editor owner inside the existing keyed reset subtree and dispose it on unmount. Recreate it when authored content changes. Leave layout and scroll sync alone.

**Acceptance:** Checking and editing in the multiple-choice preview cannot touch authored content, real learner data, or host persistence. Reset clears preview input, attempts, and review state together without resetting the author pane. Author edits appear in the preview. Submission preview is a separate task.

**Verify:** SyncedEditorPreview practice story and browser spec; then the [queue checks](README.md#agent-handoff).
