# 10 · Practice footer and review

Decision: [§5](../../../../../learnings/2026-12-12-interactivity-solution3.md)

**Scope:** `src/blocks/worksheet/Worksheet.tsx`, `WorksheetFooter.tsx`, and the focused spec/story. Keep review state local to the worksheet in Answering mode. Use the existing check operation; do not duplicate eligibility or move state into the editor.

**Acceptance:** One **Überprüfen** action, disabled when none are eligible. A successful check locks all inputs and shows feedback only for evaluable responses; a failed check leaves answering active. **Weiter bearbeiten** preserves answers and counts, hides non-final feedback, and unlocks non-exhausted inputs. A fresh editor from a snapshot starts in answering with exhausted responses still locked and their feedback visible. Omit the continue action when nothing can be edited. Check focus and status announcements against the design guide.

**Verify:** Worksheet interaction spec and the multiple-choice story in a browser; then the [queue checks](README.md#agent-handoff).
