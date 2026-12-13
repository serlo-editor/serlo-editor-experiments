# 04 · Batch writes

Decision: [§5, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/editor/editor.ts` and `editor.spec.ts`. Expose a synchronous way to group learner writes using the existing store transaction. Keep the editor independent of worksheet policy and don't introduce rollback.

**Acceptance:** A successful batch writing two attempt entries produces one notification, and the observer can read both updated values. Document that callers must finish preparation before a batch because transactions do not roll back writes.

**Verify:** `editor.spec.ts`; then the [queue checks](README.md#agent-handoff).
