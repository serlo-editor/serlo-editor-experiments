# 14 · Fill in the gaps

Decision: [§3, §5](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/fill-gaps/`, its spec/story, and minimal registration with worksheet schemas. Implement the gap response and readiness rules in the exercise definition, without adding a worksheet type branch.

**Acceptance:** At least one filled gap counts as an answer. Missing required gaps make it not ready to evaluate. A partially filled response survives serialization and reload without consuming an attempt or showing a result. Completing every required gap makes it eligible through the existing practice contract.

**Verify:** Fill-gaps spec and gallery story; then the [queue checks](README.md#agent-handoff).
