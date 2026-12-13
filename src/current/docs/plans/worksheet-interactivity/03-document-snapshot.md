# 03 · Attempts and whole-document snapshots

Decision: [§4, §6, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/editor/editor.ts` and `editor.spec.ts`. Add typed attempt records and a detached whole-document snapshot. Preserve the existing typed content, answer, and feedback APIs. Accept existing JSON input without `attempts`, defaulting it to `{}`; new output always includes it.

**Acceptance:** All four sections round-trip with stable IDs. Invalid attempt values are rejected. Reading a snapshot does not write or notify. No policy logic or transient state belongs in `Editor`.

**Review caveat:** `openRoot()` doesn't initialize an already-populated root. Don't conflate old JSON input with existing pre-attempts flat/Yjs roots. Confirm whether those roots must be supported. If migration is required, propose a separate explicit task before assuming compatibility; don't add implicit migration on read.

**Verify:** `editor.spec.ts`; then the [queue checks](README.md#agent-handoff).
