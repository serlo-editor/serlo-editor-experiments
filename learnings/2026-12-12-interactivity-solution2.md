# Interactivity — Shared exercise operations with arrangement-owned coordination

## 1. Core idea

Extend existing `Editor` and `exercise()` abstractions rather than introduce a separate learning-session framework or interaction engine.

- **Exercise instances** own authored content and optional interaction settings.
- **Exercise types** define answer structure, feedback structure, evaluation and rendering.
- **Shared exercise operations** implement checking, retrying and interaction permissions once for all exercise types.
- **Learning arrangements** provide default interaction settings and coordinate their children.
- **Editor** holds current learner data.
- **Host LMS** manages persistence, submission, review workflow and feedback release.

The same multiple-choice implementation supports standalone practice, collective worksheet checking and homework. Only its effective interaction settings differ.

```text
┌────────────────────────────────────────────────────────────┐
│                        Host LMS                            │
│          Persistence · Submission · Review · Mode          │
└─────────────────────────────┬──────────────────────────────┘
                              │
┌─────────────────────────────▼──────────────────────────────┐
│                          Editor                            │
│                                                            │
│   Content       Answers       Feedback       Attempts      │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                     Worksheet                        │  │
│  │                                                      │  │
│  │   Defaults · Collective checking · Submission UI     │  │
│  │                                                      │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │            Shared exercise operations          │  │  │
│  │  │                                                │  │  │
│  │  │  resolveInteraction()    canAnswer()           │  │  │
│  │  │  canCheck()              checkExercise()       │  │  │
│  │  │  canRetry()              retryExercise()       │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  │                                                      │  │
│  │      Multiple choice    Gaps     Open response       │  │
│  │                                                      │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

TypeScript examples below illustrate proposed behavior, not existing or compiled APIs.

## 2. Research foundations

| Reference              | Adopt                                                                     |
| ---------------------- | ------------------------------------------------------------------------- |
| H5P                    | Common exercise capabilities and arrangement-owned coordination           |
| Moodle Question Engine | Separation of exercise definition, interaction behavior and learner state |
| BookWidgets            | Reusable exercise catalog and worksheet-level configuration               |
| Formative              | Distinct checking, submission, feedback visibility and retry semantics    |
| QTI                    | Scoped interaction settings and exercise-level exceptions                 |
| zebis.digital          | Separation between document interaction and external learning management  |
| Wayground              | Understandable behavior presets                                           |

Adopt these principles without introducing behavior plugins, a general workflow engine, detailed attempt history or a separate assessment framework.

## 3. Authored interaction settings

Use constrained interaction configurations instead of independent boolean flags.

```ts
type AttemptLimit = number | "unlimited"

type Interaction =
  | { type: "individual"; maxAttempts: AttemptLimit }
  | { type: "collective"; maxAttempts: AttemptLimit }
  | { type: "teacher-feedback" }
  | { type: "collect-only" }
```

| Interaction      | Behavior                                                                       |
| ---------------- | ------------------------------------------------------------------------------ |
| Individual       | Learner checks one exercise and receives immediate feedback.                   |
| Collective       | Arrangement checks eligible exercises together and displays feedback.          |
| Teacher feedback | Learner answers, submits document and receives feedback after teacher release. |
| Collect only     | Learner answers without correctness evaluation.                                |

Document submission remains a separate worksheet-level setting.

Only automatically evaluable exercise types support individual and collective checking.

### Example worksheet

```ts
const worksheet = {
  type: "worksheet",

  defaultInteraction: { type: "collective", maxAttempts: 2 },

  submission: true,

  children: [
    {
      id: "a",
      type: "multiple-choice",
      question: "What is 2 + 2?",
      interaction: { type: "individual", maxAttempts: "unlimited" },
    },
    { id: "b", type: "multiple-choice", question: "What is 3 × 4?" },
    { id: "c", type: "fill-in-the-gaps", text: "Berlin is the capital of ___." },
    {
      id: "d",
      type: "open-response",
      question: "Explain your reasoning.",
      interaction: { type: "teacher-feedback" },
    },
  ],
}
```

Effective behavior:

```text
Worksheet
│
│ Default: Collective checking, 2 attempts
│
├── A: Multiple choice
│      Individual checking, unlimited attempts
│
├── B: Multiple choice
│      Collective checking, 2 attempts
│
├── C: Fill in the gaps
│      Collective checking, 2 attempts
│
└── D: Open response
       Teacher feedback
```

A and B use identical exercise implementations.

## 4. Interaction inheritance

Use live inheritance with optional exercise-level overrides.

```ts
function resolveInteraction(worksheet, exercise) {
  return exercise.interaction ?? worksheet.defaultInteraction
}
```

Changing worksheet defaults immediately affects all exercises without explicit overrides.

```text
Before changing worksheet defaults

Worksheet: Collective checking
├── A: Individual checking       (override)
├── B: Collective checking       (inherited)
├── C: Collective checking       (inherited)
└── D: Teacher feedback          (override)


After changing worksheet defaults

Worksheet: Teacher feedback
├── A: Individual checking       (override)
├── B: Teacher feedback          (inherited)
├── C: Teacher feedback          (inherited)
└── D: Teacher feedback          (override)
```

Overrides replace complete interaction configurations rather than individual properties. This prevents incompatible combinations of inherited settings.

Validate effective interaction against exercise capabilities. For example, an open response without automatic evaluation cannot inherit collective checking unchanged. Provide a compatible default such as collection without evaluation and make the effective behavior visible to the author.

Copying an exercise duplicates authored content and explicit settings, assigns fresh IDs and never copies learner data.

## 5. Authoring experience

Teachers configure pedagogical behavior rather than technical interaction primitives.

### Worksheet settings

```text
Interaction
──────────────────────────────────────────

How should learners receive feedback?

○ Check each exercise individually
● Check exercises together
○ Receive feedback from a teacher
○ Collect answers without checking


Allowed attempts

○ Once
● [ 2 ] attempts
○ Unlimited


Submission

☑ Submit completed worksheet
```

### Exercise settings

```text
Interaction
──────────────────────────────────────────

● Use worksheet settings
  Check together · 2 attempts

○ Customize this exercise
```

When customization is enabled:

```text
Interaction
──────────────────────────────────────────

○ Use worksheet settings
● Customize this exercise

  Feedback
  [ Check individually                ▾ ]

  Allowed attempts
  [ Unlimited                         ▾ ]
```

Only show settings supported by the exercise type.

Practice worksheets, homework worksheets and standalone exercises are configurations of the same worksheet arrangement, not separate content types.

## 6. Learner data

Preserve existing separation between content, answers and feedback. Add attempt counts.

```ts
{
  content: {
    // Authored worksheet and exercises
  },

  answers: {
    a: { selected: ["option-1"] },
    b: { selected: ["option-3"] },
    d: { text: "My explanation..." },
  },

  feedbacks: {
    a: {
      evaluation: {
        correct: false,
      },
    },
  },

  attempts: {
    a: 1,
  },
}
```

| Data                           | Persistence             |
| ------------------------------ | ----------------------- |
| Authored content               | Persist                 |
| Current learner answers        | Persist                 |
| Current feedback               | Persist                 |
| Accumulated attempt counts     | Persist                 |
| Current navigation position    | Persist when applicable |
| Previous answer attempts       | Do not persist          |
| Progress summary               | Derive                  |
| Effective interaction settings | Derive                  |
| Available learner actions      | Derive                  |
| Ephemeral UI state             | Do not persist          |

Absent attempt count means zero.

Distinguish evaluation results from teacher comments. A teacher adding a comment does not necessarily mean an exercise has been evaluated.

```ts
type Feedback<Evaluation> = { evaluation?: Evaluation; teacherComment?: string }
```

The exact feedback structure remains exercise-specific.

Avoid introducing redundant persisted flags such as `isChecked`, `canRetry` or `isCompleted` when they can be derived from current learner data and authored settings.

## 7. Exercise definitions

Extend existing `exercise()` factory with exercise-specific capabilities.

```ts
const multipleChoice = exercise({
  unit: {
    // Multiple-choice content schema
  },

  answer: {
    // Selected options schema
  },

  feedback: {
    // Evaluation and feedback schema
  },

  hasAnswer(unit, answer) {
    return answer.selected.length > 0
  },

  grade(unit, answer) {
    const expected = unit.options.filter((option) => option.correct).map((option) => option.id)

    return {
      correct:
        expected.length === answer.selected.length &&
        expected.every((id) => answer.selected.includes(id)),
    }
  },

  render: MultipleChoice,
})
```

Open response:

```ts
const openResponse = exercise({
  unit: {
    // Prompt schema
  },

  answer: {
    // Free-text answer schema
  },

  feedback: {
    // Teacher feedback schema
  },

  hasAnswer(unit, answer) {
    return answer.text.trim().length > 0
  },

  render: OpenResponse,
})
```

No `grade()` function is required for exercises without automatic evaluation.

### Exercise responsibilities

| Capability          | Required |
| ------------------- | -------- |
| Content schema      | Yes      |
| Answer schema       | Yes      |
| Feedback schema     | Yes      |
| `hasAnswer()`       | Yes      |
| `grade()`           | Optional |
| Custom answer reset | Optional |
| Rendering           | Yes      |

Exercise definitions do not implement:

- Attempt counting.
- Checking permissions.
- Generic retry behavior.
- Worksheet coordination.
- Submission.
- Feedback release.
- Navigation.

These responsibilities belong to shared operations, arrangements and host integration.

## 8. Shared exercise operations

Implement interaction behavior through ordinary functions.

```ts
resolveInteraction(...)
canAnswer(...)
canCheck(...)
checkExercise(...)
canRetry(...)
retryExercise(...)
```

Use identical operations for all exercise types.

### 8.1. Answering

An exercise can be answered when:

- Editor is in answering mode.
- Current response is not locked by an evaluation.
- Applicable attempt limit has not been exhausted.
- Host lifecycle context permits answering.

```ts
function canAnswer(editor, unit, interaction) {
  return (
    editor.mode === EditorMode.Answering &&
    !hasEvaluation(editor, unit.id) &&
    hasAttemptsRemaining(editor, unit, interaction)
  )
}
```

Answer editing must respect these permissions at the operation boundary, not merely through disabled UI controls.

Providing or editing an answer does not consume an attempt.

### 8.2. Checking

```ts
type CheckSource = "individual" | "collective"
```

```ts
function canCheck(editor, unit, definition, interaction, source) {
  const answer = editor.answers.get(unit.id)

  return (
    editor.mode === EditorMode.Answering &&
    interaction.type === source &&
    definition.grade !== undefined &&
    answer !== undefined &&
    definition.hasAnswer(unit, answer) &&
    !hasEvaluation(editor, unit.id) &&
    hasAttemptsRemaining(editor, unit, interaction)
  )
}
```

```ts
function checkExercise(editor, unit, definition, interaction, source) {
  if (!canCheck(editor, unit, definition, interaction, source)) {
    return false
  }

  const answer = editor.answers.get(unit.id)
  const result = definition.grade(unit, answer)

  if (result === null) return false

  recordEvaluation(editor, unit.id, result)

  return true
}
```

Recording an evaluation updates feedback and attempt count together.

```ts
function recordEvaluation(editor, id, result) {
  const attempts = editor.attempts.get(id) ?? 0

  editor.batch(() => {
    editor.feedbacks.set(id, { evaluation: result })
    editor.attempts.set(id, attempts + 1)
  })
}
```

`editor.batch()` denotes a proposed coordinated write operation. Existing store transactions coalesce notifications but do not roll back failed writes. Prepare and validate results before committing changes where necessary.

### 8.3. Retries

```ts
function canRetry(editor, unit, interaction) {
  return (
    editor.mode === EditorMode.Answering &&
    supportsRetries(interaction) &&
    hasEvaluation(editor, unit.id) &&
    hasAttemptsRemaining(editor, unit, interaction)
  )
}
```

```ts
function retryExercise(editor, unit, interaction) {
  if (!canRetry(editor, unit, interaction)) return

  editor.batch(() => {
    resetAnswer(editor, unit)
    editor.feedbacks.delete(unit.id)
  })
}
```

Default retry behavior:

- Clear current learner response.
- Clear current attempt feedback.
- Clear attempt-specific interaction state.
- Preserve authored content.
- Preserve accumulated attempt count.

Exercise definitions may customize response reset where necessary.

### 8.4. Attempt counting

Use `maxAttempts` internally to avoid ambiguity between attempts and retries.

| Author setting    | `maxAttempts` |
| ----------------- | ------------- |
| No retries        | `1`           |
| One retry         | `2`           |
| Two retries       | `3`           |
| Unlimited retries | `"unlimited"` |

| Operation                   | Consumes attempt                |
| --------------------------- | ------------------------------- |
| Providing an answer         | No                              |
| Editing an answer           | No                              |
| Individual evaluation       | Yes                             |
| Collective evaluation       | Yes, per evaluated exercise     |
| Explicit teacher evaluation | Yes                             |
| Editing teacher comments    | No                              |
| Starting a retry            | No                              |
| Saving                      | No                              |
| Reloading                   | No                              |
| Displaying feedback         | No                              |
| Submission                  | Only when triggering evaluation |

## 9. Exercise interaction lifecycle

Represent the lifecycle through current learner data and available operations.

```text
                 ┌───────────────────┐
                 │    Unanswered     │
                 └─────────┬─────────┘
                           │
                           │ Answer
                           ▼
                 ┌───────────────────┐
             ┌──►│     Answered      │
             │   └─────────┬─────────┘
             │             │
             │ Edit        │ Check
             └─────────────┤
                           ▼
                 ┌───────────────────┐
                 │     Evaluated     │
                 │  Response locked  │
                 └─────────┬─────────┘
                           │
                 Attempts remaining?
                    ╱             ╲
                  Yes              No
                   │                │
                   ▼                ▼
              Retry allowed    Remains locked
                   │
                   │ Retry
                   ▼
              Unanswered
```

Evaluated answers remain locked until an explicit retry.

### Example: two allowed attempts

```text
Action             Answer       Feedback       Attempts
─────────────────────────────────────────────────────────
Initial            —            —              0
Select option B    B            —              0
Check              B            Incorrect      1
Reload             B            Incorrect      1
Retry              —            —              1
Select option C    C            —              1
Check              C            Incorrect      2
Reload             C            Incorrect      2
```

Further retries are unavailable.

An open response configured for collection does not need to enter an evaluated state to be considered answered.

**Completion is not synonymous with correctness.**

## 10. Rendering

Keep rendering separate from evaluation.

The `exercise()` wrapper resolves interaction settings, derives permissions and provides exercise-specific renderers with appropriate data and operations.

```ts
{
  mode: EditorMode.Answering,

  unit,
  answer,
  feedback,

  interaction: {
    canAnswer,
    showCheckButton,
    canCheck,
    canRetry,
    attemptsRemaining,

    check,
    retry,
  },
}
```

Shared wrapper:

```tsx
function ExerciseView({ unit, definition }) {
  const interaction = useExerciseInteraction(unit, definition)

  return (
    <>
      <ExerciseContent
        unit={unit}
        answer={interaction.answer}
        feedback={interaction.feedback}
        disabled={!interaction.canAnswer}
        onAnswer={interaction.answerExercise}
      />

      <InteractionBar interaction={interaction} />
    </>
  )
}
```

Exercise-specific renderers handle:

- Response inputs.
- Selection and editing.
- Exercise-specific feedback presentation.

Shared renderer handles:

- Check buttons.
- Retry buttons.
- Attempt information.
- Generic interaction permissions.

### Important rendering invariant

Rendering must never trigger evaluation.

In particular:

- Opening feedback mode does not automatically grade missing responses.
- Rerendering does not consume an attempt.
- Rendering an unanswered exercise does not require persisting an empty response.
- Rendering does not create evaluation feedback merely because it is missing.

## 11. Worksheet coordination

A worksheet is the initial and default learning arrangement.

It defines:

- Default interaction settings.
- Semantic content scope.
- Collective checking.
- Whether document submission is offered.

### Collective checking

```ts
function checkWorksheet(editor, worksheet) {
  editor.batch(() => {
    for (const unit of getExercises(worksheet)) {
      const definition = getExerciseDefinition(unit)
      const interaction = resolveInteraction(worksheet, unit)

      checkExercise(editor, unit, definition, interaction, "collective")
    }
  })
}
```

Traverse semantic document content rather than mounted React components.

### Eligibility rules

| Exercise state                           | Collective checking |
| ---------------------------------------- | ------------------- |
| Answered, collective, attempts available | Evaluate            |
| Unanswered                               | Skip                |
| Individual checking                      | Skip                |
| Already evaluated                        | Skip                |
| Attempt limit exhausted                  | Skip                |
| Teacher feedback                         | Skip                |
| Collect only                             | Skip                |
| No automatic evaluation capability       | Skip                |

Each successfully evaluated exercise consumes one attempt.

Repeated collective checking without newly eligible responses does not consume additional attempts.

### Example

```text
Before collective checking

A   Individual      Answered        0 attempts
B   Collective      Answered        0 attempts
C   Collective      Unanswered      0 attempts
D   Teacher         Answered        0 attempts


After collective checking

A   Individual      Answered        0 attempts
B   Collective      Evaluated       1 attempt
C   Collective      Unanswered      0 attempts
D   Teacher         Answered        0 attempts
```

Collective checking neither submits the worksheet nor changes the document lifecycle.

## 12. Host-controlled lifecycle

Retain existing editor modes:

```ts
enum EditorMode {
  EditingContent = "editing-content",
  Answering = "answering",
  GivingFeedback = "giving-feedback",
  ViewingFeedback = "viewing-feedback",
}
```

| Mode            | Behavior                                                         |
| --------------- | ---------------------------------------------------------------- |
| EditingContent  | Edit educational content and interaction settings.               |
| Answering       | Enter responses, check and retry according to authored settings. |
| GivingFeedback  | View submitted responses and provide teacher feedback.           |
| ViewingFeedback | View responses and released feedback without editing.            |

Read-only presentation should additionally be supported without creating learner data or exposing interaction controls.

Global editor mode determines the experience. Individual exercise state determines which actions are available within that experience.

For example, during `Answering`, exercise A may already display automatic feedback while exercise B remains unanswered.

### Responsibility boundary

```text
Serlo Editor                         Host LMS
─────────────────────────────        ───────────────────────────
Author interaction settings
Capture learner answers
Check individual exercises
Check collective exercises
Expose learner data           ────►  Save learner data

Request submission            ────►  Persist submission
                                     Manage lifecycle
                              ◄────  Open review context

Provide teacher feedback      ────►  Save feedback
                                     Release feedback
                              ◄────  Supply released feedback

Display released feedback
```

Host owns:

- Persistence.
- Submission success and failure.
- Duplicate submission handling.
- Access permissions.
- Teacher review workflow.
- Feedback release.
- Reopening submitted documents.
- Starting genuinely new learner sessions.

Author owns pedagogical behavior through document settings.

The host does not override authored interaction settings merely by selecting an editor mode.

## 13. Submission and teacher feedback

Submission always applies to the entire learning document.

```ts
function submitDocument(editor, host) {
  return host.submit({
    answers: editor.answers.snapshot(),
    feedbacks: editor.feedbacks.snapshot(),
    attempts: editor.attempts.snapshot(),
  })
}
```

Submission makes current learner data available to the host. It does not automatically imply evaluation.

### Homework workflow

```text
Learner answers exercises
          │
          ▼
Host continuously saves responses
          │
          ▼
Learner submits document
          │
          ▼
Host confirms submission
          │
          ▼
Teacher opens feedback experience
          │
          ▼
Teacher evaluates responses
and provides feedback
          │
          ▼
Host releases feedback
          │
          ▼
Learner views released feedback
```

Teacher feedback can include:

- Explicit correctness evaluation.
- Written feedback.
- Feedback without correctness evaluation.

Where supported, automatic evaluation may be explicitly requested during review. It must not be triggered merely by opening the review experience.

The editor does not maintain a second submission or feedback-release lifecycle.

Host must supply feedback appropriate to the current user and context. Hiding feedback in the UI is not a confidentiality boundary.

## 14. Preview

Preview uses a separate editor instance with isolated learner data.

```ts
function createPreview(content) {
  return createEditor({
    content,
    answers: {},
    feedbacks: {},
    attempts: {},
    mode: EditorMode.Answering,
  })
}
```

```text
               Authored content
                       │
             ┌─────────┴─────────┐
             ▼                   ▼
       Authoring editor     Preview editor
                               │
                               ├── Preview answers
                               ├── Preview feedback
                               └── Preview attempts
```

Preview:

- Uses actual exercise implementations.
- Uses actual interaction operations.
- Uses actual worksheet coordination.
- Reflects author edits.
- Can reset preview attempts independently.
- Never invokes real persistence or submission callbacks.
- Never modifies actual learner data.

Preview submission and review can be simulated through an isolated host integration.

## 15. Future learning arrangements

Future arrangements reuse the same exercise definitions and shared interaction operations.

```text
                    Learning path
                          │
          ┌───────────────┼────────────────┐
          ▼               ▼                ▼
    Standalone       Interactive       Practice
     exercise           video          worksheet
          │               │                │
          └───────────────┼────────────────┘
                          ▼
                Shared exercise operations
```

Each arrangement owns its specific coordination behavior.

| Arrangement             | Additional responsibility                          |
| ----------------------- | -------------------------------------------------- |
| Worksheet               | Collective checking                                |
| Sequential question set | Current question and linear progression            |
| Interactive video       | Video synchronization and conditional continuation |
| Learning path           | Navigation between activities                      |
| Adaptive learning path  | Conditional progression based on outcomes          |

Example future progression:

```ts
function getNextActivity(exercise) {
  const outcome = getExerciseOutcome(exercise)

  switch (outcome) {
    case "correct":
      return activityC

    case "incorrect":
      return explanationB

    default:
      return undefined
  }
}
```

Navigation decisions consume exercise outcomes without modifying exercise implementations.

Do not introduce a generic arrangement interface, navigation engine or branching-rule language before implementing a second arrangement.

## 16. Responsibility summary

| Responsibility                         | Owner                    |
| -------------------------------------- | ------------------------ |
| Authored exercise content              | Exercise instance        |
| Exercise-specific interaction override | Exercise instance        |
| Default interaction                    | Worksheet                |
| Answer schema                          | Exercise type            |
| Feedback schema                        | Exercise type            |
| Answer detection                       | Exercise type            |
| Automatic evaluation                   | Exercise type            |
| Exercise-specific response reset       | Exercise type            |
| Effective interaction resolution       | Shared function          |
| Checking permissions                   | Shared function          |
| Evaluation and attempt recording       | Shared function          |
| Retry permissions and execution        | Shared function          |
| Generic interaction controls           | Exercise wrapper         |
| Collective checking                    | Worksheet                |
| Current learner data                   | Editor                   |
| Preview isolation                      | Separate editor instance |
| Submission and persistence             | Host                     |
| Feedback release and reopening         | Host                     |

## 17. Implementation sequence

1. Expose `grade()` and add `hasAnswer()` to existing exercise factory.
2. Make automatic evaluation optional.
3. Remove implicit evaluation from rendering.
4. Introduce interaction settings and worksheet defaults with live inheritance.
5. Add persistent attempt counts.
6. Implement shared checking and retry operations.
7. Extend learner render props and shared interaction controls.
8. Implement worksheet-level collective checking.
9. Integrate document submission and teacher feedback.
10. Implement isolated preview.

Validate using one mixed worksheet containing:

- Individually checked multiple choice.
- Collectively checked multiple choice.
- Collectively checked fill-in-the-gaps.
- Open response receiving teacher feedback.

## 18. Architectural invariants

- One editor instance has exactly one root learning arrangement.
- Exercise implementations are independent of their surrounding arrangement.
- Rendering never triggers evaluation.
- Answering, evaluating, displaying feedback and submitting are distinct operations.
- Each explicit evaluation consumes exactly one attempt.
- Retry preserves accumulated attempt count.
- Feedback belongs to the current learner response.
- Collective checking respects effective interaction settings.
- Checking an exercise or arrangement never submits the document.
- Completion does not require correctness.
- Preview never changes actual learner data.
- Host lifecycle management remains separate from authored pedagogical behavior.

---

**Central design principle:**

> Exercise types define what can be answered and evaluated. Shared operations define how interaction works. Learning arrangements determine when operations apply. The host manages what happens outside the document.
