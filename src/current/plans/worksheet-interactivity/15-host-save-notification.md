# 15 · Host save notification

Decision: [§4, §6](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/editor/editor.ts` and `editor.spec.ts`. Expose durable learner-data changes (`answers`, `feedbacks`, and `attempts`) separately from the editor's general render invalidation and from submission. Keep host persistence out of the editor. Don't infer a data change from the current mode.

**Acceptance:** A host can observe and save learner-section edits, including teacher comments and a batch of attempt writes. Mode changes, rendering, and authored-content-only edits do not emit learner-save notifications. Observers see the completed batch, not a series of intermediate counts.

**Verify:** `editor.spec.ts`; then the [queue checks](README.md#agent-handoff).
