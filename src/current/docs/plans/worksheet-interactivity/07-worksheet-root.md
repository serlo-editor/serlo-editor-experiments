# 07 · Worksheet root

Decision: [§1–2, §4, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/worksheet/`, its story/spec, and minimal block exports or schema wiring. Compose existing rich text and multiple choice as heterogeneous children with stable IDs. Default to unlimited practice. Use the worksheet as the root in worksheet stories, not as a requirement on the generic editor or unrelated stories. Keep policy storage replaceable for the next task.

**Acceptance:** A text-only worksheet renders without a footer or learner writes. A one-exercise worksheet renders the same exercise definition as a mixed worksheet. Content and IDs round-trip. No interaction logic yet.

**Verify:** Worksheet spec and text-only/one-exercise stories; then the [queue checks](README.md#agent-handoff).
