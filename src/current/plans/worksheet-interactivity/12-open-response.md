# 12 · Open response

Decision: [§3–4, §6](../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/open-response/`, its spec/story, and the shared arrangement element and preview learner-record schemas. Implement authored prompt, learner text, and a separate teacher comment. No automatic evaluation capability and no exercise-level confirmation button.

**Acceptance:** Empty or whitespace-only text is unanswered; intermediate edits still persist. Feedback modes show the response read-only and allow only teachers to edit teacher comments. No correctness result is derived.

**Verify:** Open-response spec and story; then the [queue checks](README.md#agent-handoff).
