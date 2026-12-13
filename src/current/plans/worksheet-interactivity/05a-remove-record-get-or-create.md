# 05a · Remove record `getOrCreate`

Decision: [§4, §8](../../../../learnings/2026-12-12-interactivity-solution3.md)

**Prerequisite:** [05 · Exercise contract](05-exercise-contract.md) has migrated the answer and feedback lookups to non-mutating reads and explicit input writes.

**Scope:** `src/schema/record.ts` and `record.spec.ts`. Remove `getOrCreate` from `StoredRecord` and its implementation. Delete the initializer-specific test and use `set` and `get` in the special-key test. Leave `DocumentStore.root.getOrCreate` unchanged.

**Acceptance:** No callers of the record method remain. Missing keys still return `undefined` without writes or notifications. Explicit `set` and `get` still work for ordinary and special keys.

**Verify:** `record.spec.ts` on the existing store fixtures; then the [queue checks](README.md#agent-handoff).
