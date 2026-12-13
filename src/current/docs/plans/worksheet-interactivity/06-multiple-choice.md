# 06 · Multiple choice

Decision: [§3, §5–6](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/multiple-choice/`, its focused spec and gallery story. Implement one concrete exercise with authored options and stable option IDs, selected IDs as the response, and separate teacher feedback. Use the factory contract, not exercise-level policy or actions. A temporary standalone gallery mount may be used for this component review; product integration uses a worksheet root.

**Acceptance:** Selection is saved only on input; at least one selection makes the response eligible. Correctness is derived and hidden while answering until requested. Review the authoring and learner presentations against the design guide.

**Verify:** The block spec and gallery story; then the [queue checks](README.md#agent-handoff).
