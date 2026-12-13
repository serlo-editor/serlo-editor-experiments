# 09 · Practice check rules

Decision: [§5, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/worksheet/interaction.ts` and `interaction.spec.ts`. Work from bound exercise capabilities and stable IDs, without React or a per-type switch. Prepare every eligible evaluation and next count before batching writes. Don't return persisted results or introduce a global coordinator.

**Acceptance:** Skip missing, unanswered, incomplete, non-evaluable, and exhausted responses. Correct and unchanged eligible answers count again. Zero retries exhausts after one check; unlimited still counts. If the second eligible evaluator throws, neither response consumes an attempt. Test with fixtures; open response and gaps need not exist yet.

**Verify:** `interaction.spec.ts`; then the [queue checks](README.md#agent-handoff).
