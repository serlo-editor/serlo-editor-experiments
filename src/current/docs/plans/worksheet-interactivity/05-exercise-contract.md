# 05 · Exercise contract

Decision: [§3–4, §6, §8](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/schema/exercise.tsx` and `exercise.spec.tsx`. Replace `grade` and render-time creation with non-mutating reads, explicit input writes, and optional pure evaluation. Keep tagged-record checks and bind concrete schemas and capabilities inside the factory. Provide a way to inspect a bound exercise by definition and stable ID without mounting it. Leave worksheet coordination out of the factory.

**Acceptance:** Rendering never creates records. Learner input persists even before it qualifies as a meaningful response; teacher input writes only teacher feedback. Reviewer and released feedback modes don't expose response edits. Automatic and teacher feedback can be shown together without storing automatic results. Missing evaluation never means incorrect. Retain the mismatched-tag rejection tests.

**Verify:** `exercise.spec.tsx`; then the [queue checks](README.md#agent-handoff).
