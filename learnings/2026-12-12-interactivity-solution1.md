# Interactivity: proposed solution

**Status:** Design proposal, 2026-12-12. TypeScript sketches illustrate intended behavior, not existing or compiled APIs.

## 1. Core idea

Extend the existing `Editor` and `exercise()` abstractions rather than introduce a learning-session framework.

- **Exercise instance:** Owns authored content and interaction settings. Copying produces an independent exercise with a new ID; no shared authored exercise references.
- **Exercise type:** Defines content, answer and feedback schemas, evaluation and rendering.
- **Shared exercise operations:** Implement checking, retries and available UI actions once for all exercise types.
- **Worksheet:** Coordinates collective checking within its own scope.
- **Host:** Owns editor mode, persistence, submission, review workflow and feedback release.

The same multiple-choice implementation supports standalone practice, collective checking and homework. Only its authored interaction settings differ.

Research inspiration: [Moodle Question Engine](https://moodledev.io/docs/6.0/apis/subsystems/question), [H5P content-type contracts](https://h5p.org/documentation/developers/contracts), [BookWidgets question types](https://www.bookwidgets.com/question-types) and [Formative assignment settings](https://help.formative.com/en/articles/6198528-additional-assign-settings). Serlo does not need their full assessment or workflow infrastructure.

## 2. Authored interaction settings

```ts
type AttemptLimit = number | "unlimited"

type Interaction =
  | { type: "individual"; maxAttempts: AttemptLimit }
  | { type: "collective"; maxAttempts: AttemptLimit }
  | { type: "teacher-feedback" }
  | { type: "collect-only" }
```

| Type             | Behavior                                                   |
| ---------------- | ---------------------------------------------------------- |
| Individual       | Learner checks one exercise and sees automatic feedback.   |
| Collective       | Arrangement checks eligible exercises together.            |
| Teacher feedback | Learner answers; host manages submission and later review. |
| Collect only     | Learner answers without evaluation.                        |

Only automatically evaluable exercise types offer individual or collective checking.

Example:

```ts
const worksheet = {
  type: "worksheet",
  defaultInteraction: { type: "collective", maxAttempts: 3 },
  children: [
    {
      id: "a",
      type: "multiple-choice",
      question: "What is 2 + 2?",
      interaction: { type: "individual", maxAttempts: 3 },
    },
    {
      id: "b",
      type: "multiple-choice",
      question: "What is 3 × 4?",
      interaction: { type: "collective", maxAttempts: 3 },
    },
  ],
}
```

Copying an exercise duplicates its authored content and settings, assigns fresh IDs to identity-bearing nodes as needed, and does not copy learner responses or feedback.

**Worksheet defaults:** Simplest option: initialize exercise settings from worksheet defaults on insertion. Offer an explicit bulk-update operation for existing exercises. If the requirement for dynamic inheritance remains, keep optional exercise settings instead and resolve them with `unit.interaction ?? worksheet.defaultInteraction`. Copying alone does not eliminate the need for inheritance if authors expect defaults to propagate.

## 3. Host-controlled modes

Retain existing modes:

```ts
enum EditorMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}
```

| Mode            | Behavior                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| EditingContent  | Edit educational content and interaction settings.                                                     |
| Answering       | Enter responses, check and retry according to settings. Show automatic feedback for checked exercises. |
| GivingFeedback  | View responses and edit teacher feedback.                                                              |
| ViewingFeedback | View responses and existing feedback; no learner editing.                                              |

Host selects mode. Editor does not persist its own submission lifecycle or feedback-release flags. The host must enforce access permissions and supply appropriate answers and feedback.

One important distinction: during `Answering`, some exercises may already have automatic feedback while others remain answerable. Global mode alone cannot determine each exercise's presentation.

## 4. Learner data

Preserve existing separate sections, adding only attempt counts:

```ts
{
  content: { /* authored worksheet */ },
  answers: {
    a: { selected: ["correct-option"] },
    b: { selected: ["wrong-option"] },
  },
  feedbacks: {
    a: { correct: true },
  },
  attempts: {
    a: 1,
  },
}
```

Absent attempt count means zero. An absent feedback record denotes no current evaluation feedback. Do not initialize feedback merely because an exercise is rendered.

Derive checked/unchecked state from existing records rather than persisting redundant exercise status. Retry clears response and feedback but preserves attempt count. Host reopening must define how old feedback is handled to avoid stale feedback or accidental edit locks.

## 5. Extend `exercise()`

The factory adds common interaction settings and exposes exercise-specific evaluation capabilities.

```ts
const multipleChoice = exercise({
  unit: { /* content schema */ },
  answer: { /* answer schema */ },
  feedback: { /* feedback schema */ },

  hasAnswer(unit, answer) {
    return answer.selected.length > 0
  },

  grade(unit, answer) {
    const expected = unit.options
      .filter(option => option.correct)
      .map(option => option.id)

    return {
      correct:
        expected.length === answer.selected.length &&
        expected.every(id => answer.selected.includes(id)),
    }
  },

  render(props) {
    return <MultipleChoice {...props} />
  },
})
```

The exercise factory exposes `hasAnswer` and optional `grade` alongside existing answer and feedback schemas. It adds the common settings schema to the content schema. Rendering reads current data; explicit operations perform evaluation. Exercises without automatic grading omit `grade`.

## 6. Shared operations

Use ordinary functions taking editor, authored exercise and its type definition. No controller class, bound exercise object or state adapter required.

```ts
type CheckSource = "individual" | "collective"

function canCheck(editor, unit, definition, source: CheckSource) {
  const settings = unit.interaction
  const answer = editor.answers.get(unit.id)
  const used = editor.attempts.get(unit.id) ?? 0

  return (
    editor.mode === EditorMode.Answering &&
    settings.type === source &&
    definition.grade !== undefined &&
    answer !== undefined &&
    definition.hasAnswer(unit, answer) &&
    !editor.feedbacks.has(unit.id) &&
    (settings.maxAttempts === "unlimited" || used < settings.maxAttempts)
  )
}

function checkExercise(editor, unit, definition, source: CheckSource) {
  if (!canCheck(editor, unit, definition, source)) return false

  const result = definition.grade(unit, editor.answers.get(unit.id))
  if (result == null) return false

  editor.batch(() => {
    editor.feedbacks.set(unit.id, result)
    editor.attempts.set(unit.id, (editor.attempts.get(unit.id) ?? 0) + 1)
  })
  return true
}
```

Retry:

```ts
function canRetry(editor, unit) {
  const settings = unit.interaction
  const used = editor.attempts.get(unit.id) ?? 0

  return (
    editor.mode === EditorMode.Answering &&
    (settings.type === "individual" || settings.type === "collective") &&
    editor.feedbacks.has(unit.id) &&
    (settings.maxAttempts === "unlimited" || used < settings.maxAttempts)
  )
}

function retryExercise(editor, unit) {
  if (!canRetry(editor, unit)) return false

  editor.batch(() => {
    editor.answers.delete(unit.id)
    editor.feedbacks.delete(unit.id)
  })
  return true
}
```

Reuse answer schema defaults when no response exists. Answer editing must respect the same guards as rendering. For automatic checking, lock evaluated answers until retry; never consume an attempt merely for resetting or rendering.

These are simplified implementation sketches: retain strong schema typing in production. `editor.batch()`, record accessors and definition lookup denote intended operations, not verified existing APIs. Existing store transactions coalesce notifications but do not roll back failed writes.

## 7. Rendering

Extend existing exercise renderer props in answering mode with optional feedback and generic interaction controls:

```ts
{
  mode: EditorMode.Answering,
  unit,
  answer,
  feedback, // undefined until checked
  interaction: {
    canAnswer,
    showCheckButton,
    canCheck,
    canRetry,
    check,
    retry,
  },
}
```

The `exercise()` wrapper derives these values and can render shared checking and retry controls. Exercise-specific renderers handle response inputs and specialized feedback presentation.

During `ViewingFeedback` and `GivingFeedback`, display the supplied feedback regardless of automatic checking settings. Within `Answering`, display automatic feedback only for the relevant checked exercise.

## 8. Worksheet coordination

A concrete worksheet implements collective checking using the same operation as individual checking:

```ts
function checkWorksheet(editor, worksheet) {
  editor.batch(() => {
    for (const unit of getExercises(worksheet)) {
      const definition = getExerciseDefinition(unit)
      checkExercise(editor, unit, definition, "collective")
    }
  })
}
```

Traverse semantic content slots, not mounted React components. Skip unanswered, individually checked, previously evaluated and attempt-exhausted exercises. Define nested arrangement boundaries when implementing nesting.

Collective checking does not submit the worksheet. If all-or-nothing evaluation is necessary, prepare and validate results before committing writes; batching by itself does not guarantee rollback.

Future interactive video or learning-path arrangements reuse shared exercise operations but implement their own progression logic. Do not introduce a generic arrangement interface before implementing a second arrangement.

## 9. Submission, review and preview

- **Submit:** Authored arrangement determines whether to show submission controls; a callback invokes host workflow. Host manages successful submission, failure, duplicate submissions and subsequent mode.
- **Teacher feedback:** Host opens editor in `GivingFeedback`, persists feedback, then gives learner access through `ViewingFeedback`. No local release mechanism. Clarify whether explicit teacher evaluation counts toward a finite attempt limit; editing comments should not be counted automatically.
- **Preview:** Separate editor instance initialized with a content snapshot and isolated learner data. Reuse normal modes, renderers and operations; never invoke real submission or persistence callbacks.

## 10. Implementation sequence

1. Expose `grade` and add `hasAnswer` to existing exercise factory.
2. Remove implicit evaluation from rendering.
3. Add interaction settings schema and attempt-count storage.
4. Implement individual checking and retries.
5. Extend learner render props; extract shared controls.
6. Implement worksheet defaults and collective checking using semantic traversal.
7. Wire submission callback and host-controlled review modes.
8. Add isolated preview.

Validate first with two multiple-choice exercises using individual and collective checking, then add open-answer teacher feedback.

## 11. Invariants and open decisions

- Evaluating a response increments its attempt count exactly once; retry preserves count.
- Feedback belongs to current answer; prevent stale feedback after edits or reopening.
- Reviewing or rendering does not accidentally evaluate an answer.
- Collective checking respects each exercise's settings and arrangement scope.
- Mode changes do not themselves alter learner data.
- Preview never changes actual learner data.
- Host mode is a UI contract, not a security boundary.

Open decisions: live inheritance versus insertion defaults; teacher evaluation and attempt limits; reopening behavior; batch evaluation failure semantics. The simplest design deliberately avoids a separate session, feedback release metadata, shared authored references, event history, behavior plugins and universal workflow controller.

**Recommendation:** Exercise instances own settings, `exercise()` provides common behavior, arrangements coordinate their children, host controls lifecycle.
