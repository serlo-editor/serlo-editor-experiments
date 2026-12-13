# 18 · Submission in SyncedEditorPreview

Decision: [§6–7](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/shared-components/synced-editor-preview/`, building on the practice preview. Add a submission story and browser coverage. Use the real worksheet's **Abgeben** flow; if simulation needs a listener, keep it attached only to the disposable editor.

**Acceptance:** Confirming **Abgeben** in preview does not call real submission or persistence listeners and leaves the real snapshot unchanged. Reset restores a clean preview without changing the author pane. Don't alter the host contract, scroll sync, or layout.

**Verify:** SyncedEditorPreview submission story and browser spec; then the [queue checks](README.md#agent-handoff).
