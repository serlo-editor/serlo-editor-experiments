# 02 · Count schema

Decision: [§2, §4](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/schema/primitives.ts`, its spec, and the schema export if needed. Add a numeric schema for non-negative integer counts. Use safe integers so counter increments can be represented exactly. Don't change string or boolean behavior.

**Acceptance:** Zero and positive counts round-trip. Invalid values, including negative numbers, fractions, and non-finite numbers, are rejected on creation, on writes, and when reading invalid stored data. A rejected write leaves the previous value intact.

**Verify:** `primitives.spec.ts`; then the [queue checks](README.md#agent-handoff).
