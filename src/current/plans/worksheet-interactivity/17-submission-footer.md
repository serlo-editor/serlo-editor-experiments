# 17 · Submission footer and host example

Decision: [§6](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/worksheet/WorksheetFooter.tsx`, its worksheet wiring/spec, and a gallery story with an example host. Use the worksheet's authored submission policy. Form the incomplete warning from exercise capabilities: unanswered responses or automatic responses that aren't ready. Don't evaluate to generate the warning.

**Acceptance:** **Abgeben** replaces self-checking. Incomplete work warns but can be confirmed; cancel does not submit. Confirmation notifies the host without correctness results or count changes. The example host reads the whole snapshot and switches modes to demonstrate read-only responses, derived feedback, and teacher comments. The editor adds no submission lifecycle or release flags.

**Verify:** Footer spec and example-host story in a browser; then the [queue checks](README.md#agent-handoff).
