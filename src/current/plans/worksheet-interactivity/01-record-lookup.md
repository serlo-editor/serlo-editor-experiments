# 01 · Non-mutating record lookup

Decision: [§3–4, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/schema/record.ts` and `record.spec.ts`. Add a typed lookup for an existing key. Leave `getOrCreate` and its callers unchanged.

**Acceptance:** An existing record can be read. An absent key returns `undefined`, leaves the snapshot unchanged, and emits no store notification.

**Verify:** `record.spec.ts` on the existing store fixtures; then the [queue checks](README.md#agent-handoff).
