# Serlo Editor — Worksheet interactivity, first implementation

**Decision record · 12 December 2026 · Target: `src/current/`**

Use this document to implement the first iteration. It records the decisions made after discussing [the interactivity problem](2026-12-06-interactivity-problem.md) and [the research](2026-12-06-interactivity-reasearch.md). Where the original problem describes broader or different behavior, **the first-iteration decisions below take precedence**. The TypeScript sketches describe semantics, not existing APIs or mandatory signatures.

## 1. The design in brief

Each learning document has one arrangement root: a `worksheet` with ordered `items`, or a `single-element` with one `element` (rich text or an exercise). The roots share the authoring workspace, learner preview and interaction rules, while only worksheets have list-editing controls. The arrangement owns the authored policy and renders **one action at the bottom of the arrangement**, not one per exercise. Arrangements containing only explanatory content render without learner records or an interaction footer. Existing worksheet snapshots remain valid without migration.

[Single-element extraction](../src/current/plans/single-lement.md) follows worksheet practice and preview in the [implementation queue](../src/current/plans/worksheet-interactivity/README.md). Practice is implemented; neutral confirmation, submission actions and host notifications are later tasks for both roots.

- **Practice:** check eligible responses together, show automatic feedback, then let learners continue editing their existing responses.
- **Submission:** collect responses without self-checking. The footer notifies the host, which reads the whole document JSON and handles submission and subsequent review.
- **Exercises:** define content, response, teacher feedback, response detection, optional automatic evaluation and exercise-specific rendering. They do not know which arrangement contains them.
- **Persistence:** `content`, `answers`, `feedbacks`, `attempts`. Only teacher-authored feedback is stored. Automatic feedback is derived. The practice review phase is temporary UI state.

The key simplification is that **reloading behaves like “Weiter bearbeiten”**. We do not restore which non-exhausted responses were checked. This eliminates the need for a persisted `checked` or `completed` flag.

## 2. Authored policy and scope

```ts
type ArrangementPolicy =
  { type: "practice"; retries: number | "unlimited" } | { type: "submission" }
```

Store the policy in authored arrangement content, not host configuration. A finite retry count is a non-negative integer. Zero retries means one initial evaluation. The default is practice with unlimited retries.

Show **Bearbeitungsmodus** only when an exercise is present. The choices are **Üben ohne Limit**, **Üben mit Limit**, and the existing **Zur Abgabe** policy (the learner submission action is not implemented yet). Only **Üben mit Limit** shows a retry count; new limits are positive whole numbers. A text-only worksheet preserves its saved choice for when an exercise is added; standalone text uses the default and does not apply the policy. All exercises share the policy, but counts are per exercise because different exercises can become eligible at different times.

Both policies work with every exercise type. An open response participates in confirmation or submission without acquiring a correctness result. No compatibility fallback or author intervention is needed.

**Not in this iteration:** individual check/retry buttons, exercise-level policy overrides or inheritance, mixed practice and submission policies, nested arrangements, navigation, hints, solutions, AI feedback or a general workflow engine. In particular, the original individual-checking and override scenarios are deferred, not requirements to implement behind hidden controls.

## 3. Exercise contract

Extend the existing `exercise()` factory. Keep the concrete unit, answer and teacher-feedback schemas typed together. Separate three questions:

```ts
type ExerciseCapabilities<Unit, Answer, Result> = {
  hasAnswer(unit: Unit, answer: Answer): boolean
  evaluation?: {
    canEvaluate(unit: Unit, answer: Answer): boolean
    evaluate(unit: Unit, answer: Answer): Result
  }
}
```

- `hasAnswer`: has the learner provided a meaningful response? A missing record is unanswered. Persist intermediate edits even when this is false.
- `canEvaluate`: is this particular response ready for automatic checking? The exercise type decides. An incomplete response must not consume an attempt.
- `evaluate`: a pure, deterministic calculation from authored content and the response. It returns exercise-specific automatic feedback. It never writes records, increments counters or changes the UI phase. Absence of `evaluation` means **no automatic evaluation**, not “incorrect”.

| Exercise         | `hasAnswer` example          | `canEvaluate` example              |
| ---------------- | ---------------------------- | ---------------------------------- |
| Multiple choice  | At least one option selected | At least one option selected       |
| Fill in the gaps | At least one gap filled      | All required gaps filled           |
| Open response    | Non-whitespace text          | No automatic evaluation capability |

These are example criteria, not worksheet rules. In particular, a partial gap response is worth saving even when not ready to check. Keep generic coordination out of exercise renderers. The arrangement can inspect its exercises through their definitions and stable IDs, without mounting React components, querying the DOM or switching on every exercise type.

## 4. Durable data versus derived state

Illustrative snapshot (exercise-specific fields abbreviated):

```ts
{
  content: {
    id: "sheet",
    type: "worksheet",
    policy: { type: "practice", retries: 1 },
    items: [/* authored blocks with stable IDs */],
  },
  answers: {
    A: { type: "multiple-choice", selected: ["option-2"] },
    B: { type: "fill-gaps", values: ["Berlin", ""] },
    C: { type: "open-response", response: "I expect …" },
  },
  feedbacks: {
    C: { type: "open-response", comment: "What led you to that prediction?" },
  },
  attempts: { A: 1 },
}
```

A `single-element` root uses `element: { id: "A", /* ... */ }` instead of `items`. Learner records are still keyed by the exercise ID, not the root ID.

- `answers`: current response per exercise ID, not response history. Create on learner input, not on render.
- `feedbacks`: teacher-authored feedback only. Create on teacher input. Teachers can add or edit their own feedback, not change automatic results or learner responses. Both kinds of feedback can be displayed together.
- `attempts`: a dedicated `Record<string, number>` of **consumed evaluations**, not remaining retries, not a generic metadata section. Missing means zero. Count unlimited practice too. Validate persisted counts as non-negative integers.

No persisted phase, completion marker, checked ID list, automatic result, progress summary, previous answers or submission/release flag. Rendering, changing editor mode, saving and loading never create learner records or consume attempts. Assume the host restores the authored content corresponding to the learner data; changing the answer key would change derived feedback.

## 5. Practice: one shared action, two temporary phases

The arrangement needs only local review state, e.g. `const [showFeedback, setShowFeedback] = useState(false)`. It starts in answering mode on every fresh load. This is separate from `EditorMode`: both practice phases occur in `EditorMode.Answering`.

### Answering → Überprüfen

An exercise is eligible if it has an answer, supports automatic evaluation, `canEvaluate` is true, and attempts remain.

```ts
function isExhausted(count: number, retries: number | "unlimited") {
  return retries !== "unlimited" && count >= 1 + retries
}
```

On one explicit check:

1. Inspect the arrangement's exercises, excluding explanatory content. Skip missing, unanswered, incomplete, non-automatically-evaluable and exhausted responses.
2. Prepare all eligible evaluations **before writing anything**. If an evaluator fails, do not consume any attempts or enter review. Do not persist the calculated results.
3. Increment each eligible exercise's count exactly once in a coordinated update. **Include correct and unchanged answers**, even if they were checked in an earlier round. No answer comparison or dirty tracking.
4. Enter review. Lock the whole arrangement temporarily, including incomplete responses. Show derived feedback only for responses that can be evaluated. Never mark incomplete or open responses incorrect.

An open response alongside automatic exercises is collected without a correctness result or attempt. For a standalone open response, use **Bestätigen** and neutral confirmation such as **Danke für deine Antwort!** rather than a correctness judgment. The same confirmation works for an open-response-only worksheet. Confirmation is temporary, not submission.

### Reviewing → Weiter bearbeiten

Set `showFeedback` to `false`. **Do not clear answers or reset counters.** Hide automatic feedback and unlock all non-exhausted responses, including previously correct ones. Learners can revise any of them or leave them unchanged.

The exception is **exhaustion**: once the limit is reached, the response stays locked and its automatic feedback remains visible, including after reload. Otherwise a learner could change a response that can never be checked again or lose the final feedback.

For practice in learner answering mode only:

```ts
const exhausted = isExhausted(count, policy.retries)
const locked = showFeedback || exhausted
const showAutomaticFeedback = (showFeedback || exhausted) && hasAnswer && canEvaluate
```

Here `canEvaluate` is false when there is no automatic evaluator. It describes response readiness, not remaining attempts: an exhausted response must still be evaluable for display. Recalculating feedback, even repeatedly, never increments a count.

### Footer guidance

Use one footer action at a time. In practice, offer **Überprüfen** for automatic checking or **Bestätigen** for confirmation. Disable checking when there is nothing eligible to check; do not require every exercise to be complete. In review, offer **Weiter bearbeiten** when editing remains possible. If all responses are exhausted, retain the final feedback without a useless retry button. Do not equate correctness with exhaustion. Follow `src/current/docs/DESIGN.md` for accessible feedback, status announcements and focus when the action changes.

### Worked example: one retry allowed

| Event                       | A: correct choice         | B: initially incorrect choice | C: partial gaps           | D: open response        |
| --------------------------- | ------------------------- | ----------------------------- | ------------------------- | ----------------------- |
| First check                 | Count 1, feedback         | Count 1, feedback             | Count 0, no result        | Count 0, no result      |
| Weiter bearbeiten or reload | Editable, answer retained | Editable, answer retained     | Partial input retained    | Text retained           |
| Learner edits               | Unchanged                 | Corrected                     | Completes gaps            | Unchanged               |
| Second check                | Count 2, exhausted        | Count 2, exhausted            | Count 1, feedback         | Count 0, no result      |
| Reload                      | Locked, feedback visible  | Locked, feedback visible      | Editable, feedback hidden | Editable, text retained |

The second check consumes another attempt for A even though it was correct and untouched. C did not lose an attempt while incomplete. No persisted checked marker is needed.

## 6. Submission and teacher feedback

The author selects submission policy. The host owns the external workflow, not the pedagogical setting.

1. While answering, show **Abgeben** in the footer. Do not expose self-checking, correctness, solutions or reviewer controls. Warn about incomplete responses but allow submission.
2. On confirmed submission, emit a document-level event. The listening host retrieves the **entire document JSON** and decides how to submit, persist, acknowledge success or handle failure. Saving an intermediate response is not submission.
3. **Submission never changes attempt counts.** There is no need to evaluate and persist automatic results on submit. The host supplies the subsequent mode and learner data. Do not maintain a second submission lifecycle inside the editor.
4. In `GivingFeedback`, show submitted responses read-only and derive automatic feedback for evaluable responses. Allow teachers to edit only teacher feedback. Neither opening this mode nor editing feedback changes counts.
5. In `ViewingFeedback`, show read-only responses, derived automatic feedback and released teacher feedback supplied by the host. The host controls release and any reopening, including which data to retain. Merely switching modes must not erase data.

Expose learner-data changes for continuous host saving separately from the submission event. Presentation and authoring must not mutate learner data. UI visibility is not an answer-key confidentiality boundary if the host delivers the key to the client.

## 7. Preview

Use the real arrangement and exercise behavior with isolated, disposable learner data and no real persistence or submission callbacks. A separate in-memory editor uses the actual root schema and authored snapshot. Author edits replace the preview attempt. **Vorschau zurücksetzen** replaces it without changing authored content, clearing the preview's learner records and local review state. Never reuse the real learner store.

## 8. Integration points in `src/current/`

Inspect these files again before implementing; the prototype may have evolved. Paths below are relative to `src/current/`.

| Path                                                                         | Relevant change                                                                                                                                                                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/editor/editor.ts`                                                       | Preserve typed content, answers and feedback. Add numeric attempts, whole-document snapshot access, submission notification and a way to batch learner updates. Keep the generic editor independent of worksheet policy. |
| `src/schema/exercise.tsx`                                                    | Replace render-time `getOrCreate`/`grade` behavior with non-mutating reads, explicit input writes and optional pure evaluation. Allow practice feedback during `Answering`. Preserve tagged-record type checks.          |
| `src/schema/exercise.spec.tsx`                                               | Current tests expect rendering to create answers and feedback. Intentionally replace those expectations with non-mutating rendering and explicit interaction behavior.                                                   |
| `src/schema/record.ts`, `src/schema/primitives.ts`                           | Support non-mutating record lookup and validated numeric counts. A missing record is not a request to create one.                                                                                                        |
| `src/schema/block.ts`, `array.ts`, `discriminated-union.ts`                  | Use existing block identity and heterogeneous children for the worksheet. Bind typed exercise capabilities inside the factory rather than making the worksheet correlate every answer schema manually.                   |
| `src/store/types.ts`                                                         | Store transactions coalesce notifications but **do not roll back writes on error**. Prepare and validate the collective operation first, then batch writes.                                                              |
| `src/blocks/shared-components/synced-editor-preview/SyncedEditorPreview.tsx` | The existing reset remounts the preview subtree. Ensure the disposable learner-data owner is reset too.                                                                                                                  |

`src/blocks/arrangement/` owns shared practice, reading and preview coordination. `Worksheet.tsx` keeps ordered item editing, cards and empty-state UI; `SingleElement.tsx` renders its block directly. Add future arrangement-level behavior once for both roots. No separate learner session, behavior registry, mounted-component registry or compiled workflow is needed.

## 9. Acceptance checklist

- A text-only arrangement renders without learner writes or an action footer. Both roots reuse the same supported element definitions.
- One arrangement policy and one footer action; no per-exercise policy or action controls.
- Partial responses survive saving and reloading. The worked example above holds, including unchanged correct answers, skipped incomplete answers and exhausted responses.
- Zero retries locks after the first evaluation. Unlimited retries still increment counts. A preparation failure does not consume any attempts.
- Confirmation never asserts correctness or consumes an attempt. Continuing and reloading preserve responses, not the temporary review phase.
- Submission warns but permits incomplete work, notifies the host and makes the full snapshot available without self-checking or counter changes.
- Teacher feedback survives reload. Automatic feedback is recalculated, never serialized. Rendering, reviewing and teacher edits do not change attempt counts.
- Preview checking, editing, resetting and simulated submission cannot change authored content, real learner data or host persistence.
