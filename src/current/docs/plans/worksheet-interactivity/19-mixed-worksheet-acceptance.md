# 19 · Mixed worksheet browser acceptance

Decision: [§5 worked example, §9](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** Worksheet gallery story and adjacent `.stories.e2e.ts` only. Reproduce the worked example using two choice exercises, partial gaps, and an open response with one retry. Reload by restoring the full snapshot into a fresh editor. Leave the eligibility matrix in the owning spec; if this test finds a production defect, report it as a separate review task.

**Acceptance:** First check counts only the choices. Continue preserves all inputs. After correcting one choice and completing the gaps, the second check counts both choices again (including the unchanged correct choice), and the gaps for the first time. The open response never consumes an attempt. After reload, only exhausted choices remain locked with feedback; gaps and open response are editable, and previous non-final feedback is hidden.

**Verify:** Run the mixed worksheet browser spec with the gallery harness; then the [queue checks](README.md#agent-handoff).
