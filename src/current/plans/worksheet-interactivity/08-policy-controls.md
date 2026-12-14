# 08 · Worksheet policy controls

Decision: [§2](../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/worksheet/WorksheetPolicyField.tsx` (or the worksheet authoring view), its spec/story, and the smallest necessary policy wiring. Don't add a general schema replacement abstraction. The existing discriminated-union helper selects a variant but doesn't provide a setter.

**Acceptance:** Authors can choose **Üben ohne Limit**, **Üben mit Limit**, or **Zur Abgabe** in one control. Only **Üben mit Limit** shows a retry count, a positive whole number. Switching policy survives a reload and changes authored content only, not answers, feedback, or attempts.

**Verify:** The policy spec and authoring story; then the [queue checks](README.md#agent-handoff).
