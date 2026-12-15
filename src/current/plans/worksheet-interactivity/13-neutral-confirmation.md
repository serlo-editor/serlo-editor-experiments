# 13 · Neutral confirmation

Decision: [§5](../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** Shared footer and interaction logic in `src/blocks/arrangement/`, with focused spec/story. Use **Bestätigen** in open-response-only practice arrangements with a meaningful response. Keep **Überprüfen** for mixed worksheets with automatic exercises.

**Acceptance:** Confirmation temporarily locks the arrangement and shows a neutral acknowledgment, never correctness or an attempt change. Continuing preserves text and unlocks it. Mixed worksheets do not grade open responses; **Überprüfen** is disabled when nothing is eligible. In mixed review, **Weiter bearbeiten** remains available if an open response or another non-exhausted input can still be edited.

**Verify:** Focused specs covering standalone and mixed practice; then the [queue checks](README.md#agent-handoff).
