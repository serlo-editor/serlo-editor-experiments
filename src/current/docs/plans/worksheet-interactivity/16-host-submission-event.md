# 16 · Host submission event

Decision: [§6](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/editor/editor.ts` and `editor.spec.ts`. Add a document-level submission notification. A listening host reads the whole snapshot; the editor does not submit, acknowledge, retry, or maintain workflow flags. No footer wiring in this task.

**Acceptance:** An explicit submission signal notifies the listener once and lets it read all four sections. It does not evaluate, mutate attempts, or emit a save notification. Input writes and mode changes don't emit submission events.

**Verify:** `editor.spec.ts`; then the [queue checks](README.md#agent-handoff).
