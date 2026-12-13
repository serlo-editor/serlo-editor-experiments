# Serlo Editor — Interactive learning arrangements

## 1. Problem and objective

Educators need to compose interactive learning documents whose behavior reflects their didactical intent. The same interactive element (e.g. multiple choice or fill in the gaps) must be reusable in different learning arrangements, from a standalone exercise to a worksheet or a branching learning path.

An exercise suitable for independent practice may offer immediate feedback and repeated attempts. The same exercise in homework may collect an answer for later review. In an interactive video, an answer may determine what happens next. These differences should not require separate implementations of the exercise type.

The central problem is to support reusable interactive elements, composable learning arrangements and author-configurable interaction behavior while keeping authoring accessible to teachers with limited technical proficiency.

This document defines the problem, requirements and scope. It does not prescribe an implementation architecture, API or data representation. `PROJECT.md` and `DESIGN.md` remain the governing product and design references.

## 2. Terminology

- **Interactive element:** an individual educational activity that captures a learner response, such as a multiple-choice exercise, a fill-in-the-gap exercise or an open-ended prediction question. An objectively correct answer is not required.
- **Learning arrangement:** the organization of learning content and interactive elements, including how they are presented, answered, evaluated and navigated.
- **Interaction policy:** the rules governing checking, feedback, retries, submission and progression within a learning arrangement. This is a conceptual distinction, not a required software abstraction.
- **Learning document:** the content loaded into one editor instance. Exactly one root learning arrangement organizes the document; it may contain no interactive elements, a single exercise or multiple activities and nested arrangements.

Ordinary interaction with content (e.g. opening a spoiler or operating a video player) is not by itself a learner response. A general framework for simulations or interactive exploration is outside the present scope.

## 3. Learning arrangements and scope

| Arrangement                               | Intended behavior                                                                                                         | Scope   |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------- |
| Standalone exercise                       | One interactive element, with appropriate checking, feedback and retry behavior.                                          | Initial |
| Practice worksheet                        | Multiple exercises below one another; supports self-directed practice and individual checking.                            | Initial |
| Homework worksheet                        | Multiple exercises below one another; collects answers for submission and subsequent feedback.                            | Initial |
| Sequential question set                   | Presentation-like arrangement displaying one activity at a time.                                                          | Future  |
| Interactive video                         | Video or associated stages containing interactive elements; answers may determine subsequent progression.                 | Future  |
| Linear learning path (in-document course) | Sequence of explanatory content and activities, with author-defined navigation.                                           | Future  |
| Adaptive learning path                    | Conditional progression between activities or nested arrangements based on learner responses or other defined conditions. | Future  |

Explanatory content may be combined with interactive elements, but an explanatory article is not a separate interactive learning arrangement requirement. Interactive explorations and simulations are not target arrangements.

A course-like arrangement means a learning sequence contained in one document. Organization of multiple independent documents into courses belongs to the host application.

## 4. Composition and reuse

Each editor instance has exactly one root learning arrangement. The host LMS can embed multiple independent editor instances on one page. Multiple arrangements within one editor must be composed under its single root.

Learning arrangements must be able to contain interactive elements, noninteractive educational content and other learning arrangements. For example, a learning path may contain an interactive video, a practice worksheet and standalone exercises.

Nesting is a long-term requirement, not a commitment to implement every combination initially. Which combinations are pedagogically meaningful and structurally valid remains to be defined.

Existing exercise types must remain reusable when developers introduce new learning arrangements. The arrangement must be able to coordinate interaction behavior without requiring arrangement-specific versions of multiple choice, fill in the gaps or other exercises.

A public plugin ecosystem is not required.

## 5. Author-controlled interaction behavior

The educator who authors the learning document determines its didactical behavior. The host application does not select the exercise's feedback, retry or progression policy on the author's behalf.

Common arrangements should have simple, sensible defaults. Authors should be able to select relevant settings without configuring every exercise from scratch. Learning arrangements provide default interaction policies that individual exercises can override. This allows educators to configure common behavior once while making didactically motivated exceptions. How defaults propagate across multiple nested arrangements, and which settings are meaningful at each level, remain open. Predefined templates are optional, not a requirement.

### 5.1 Checking and feedback

The design must distinguish providing an answer, checking or evaluating it, displaying feedback and submitting responses. These operations need not happen simultaneously.

Required or desired capabilities:

| Capability                                                | Scope or status                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Explicit individual checking (e.g. a Check answer button) | Required                                                                       |
| Collective checking of a set of exercises                 | Required in the initial implementation                                         |
| Immediate automatic feedback without an explicit check    | Potential future capability; not an initial requirement                        |
| Delayed feedback, e.g. after submission                   | Required                                                                       |
| Manual feedback from a teacher                            | Required                                                                       |
| AI-assisted feedback                                      | Desired future capability; provider and mechanism unspecified                  |
| Self-evaluation against a model solution                  | Possible future capability                                                     |
| Answer collection without correctness evaluation          | Required, including open-ended questions without an objectively correct answer |

At minimum, authors must be able to configure these combinations:

| Checking                           | Feedback visibility                     |
| ---------------------------------- | --------------------------------------- |
| Explicit individual checking       | Immediately after checking the exercise |
| Collective checking                | After checking the set of exercises     |
| Checking after document submission | When the teacher releases feedback      |

The combinations are required capabilities, not a prescription for independent settings or a particular configuration UI. Individual checking and feedback may occur while other exercises remain unanswered; neither implies document submission. Collective checking applies only to exercises whose effective policy specifies collective checking. Exercises that override this policy with individual checking are excluded from the collective operation.

Pedagogical evaluation is in scope; formal grading, examinations and assessment workflows are not. Feedback must be appropriate to the exercise and the surrounding learning arrangement. An exercise that cannot be evaluated automatically must not prevent a learner from completing an arrangement merely because no correctness result exists.

### 5.2 Retries

Authors must be able to permit or prohibit retries, specify a finite number of retries or allow unlimited retries. Whether learners can retry after receiving feedback depends on the authored policy.

Retry behavior is exercise-dependent. By default, starting a retry clears the previous learner response, its feedback and attempt-specific interaction state, while retaining authored content (including correct and incorrect answer options) and the accumulated attempt count. The learner starts a fresh attempt. Attempt limits must survive document reloads; previous answer attempts need not be stored.

Each explicit evaluation of an exercise consumes one attempt, whether triggered individually or through collective checking. A collective check consumes one attempt for each exercise actually evaluated. Editing an answer, starting a retry, saving, reloading or merely displaying feedback does not itself consume an attempt. Submission consumes an attempt only insofar as it triggers an evaluation.

### 5.3 Hints and solutions

Hints, solutions and feedback are separate pedagogical concepts. Their availability need not coincide. Hints and solutions are not required in the initial implementation, but the problem definition must not preclude them.

## 6. Progression and navigation

Future sequential and branching arrangements must support author-defined progression conditions. Possible conditions include an answer being provided, submitted or evaluated as correct. Completion is not synonymous with correctness.

For adaptive arrangements, a displayed activity may produce a trigger that selects a subsequent activity or arrangement. A transition may return to the same activity, enabling retry loops. For example:

```text
Question A
  correct   → Activity C
  incorrect → Explanation B → Question A
```

Backward navigation is available only when explicitly permitted by the author. When revisiting an activity, learners should see previously recorded answers and feedback. Whether revisited answers may be changed, and what happens to dependent downstream responses if changes are permitted, remain open for future arrangements. A return to the same activity through a retry transition follows the retry policy instead.

Progress should be derived from current learner data and authored rules rather than maintained as an independent persisted progress summary. Current navigation position must be restorable. Detailed path history is not required.

## 7. Learner data and integration

Keep authored content, learner responses and feedback distinguishable, as required by `PROJECT.md`.

| Data                                                          | Requirement                                                                 |
| ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Current answer per exercise                                   | Save and restore                                                            |
| Feedback                                                      | Save and restore                                                            |
| Current navigation position                                   | Save and restore where applicable                                           |
| Progress summary                                              | Calculate from current data; do not persist a redundant summary             |
| Attempt count                                                 | Save and restore where applicable to enforce authored limits across reloads |
| Previous answer attempts                                      | Do not retain attempt history initially                                     |
| Navigation/path history                                       | Do not retain                                                               |
| Ephemeral UI state (e.g. open hints, video playback position) | Do not include in persisted learning data                                   |

The distinction between learner response data and additional arrangement state must be preserved conceptually; their exact storage schema is not decided. Persist the minimal attempt count needed to enforce retry limits; do not retain full attempt history. The data representation remains open. Attempt counts increase on explicit evaluation, as defined in section 5.2.

### 7.1 Saving and submission

- The editor exposes changes in learner data so that a host LMS can continuously save responses and feedback as appropriate. Persistence belongs to the host.
- Submission always transitions the entire learning document into its next lifecycle stage and makes its learner responses available to the host application. The host decides subsequent external workflow steps.
- Saving an intermediate answer is not necessarily submission; submission is not necessarily evaluation.
- Individual exercises may be answered, checked and retried before document submission. Checking a nested arrangement does not submit it independently or transition the document lifecycle.
- Whether a submitted document can be reopened for further answering or resubmission belongs to the host LMS workflow. The host determines whether and how to reopen it, including which existing feedback and attempt counts to retain. The editor must support loading the corresponding learner data and lifecycle context without imposing a reopening workflow.

The editor must support authoring, read-only presentation, learner interaction and feedback experiences. Preview must reuse actual learner behavior with isolated interaction state and must never persist preview interactions as actual learner data. The existing editor modes do not by themselves define the lifecycle of each individual exercise.

## 8. Initial implementation scope and acceptance scenarios

Focus on standalone exercises, practice worksheets and homework worksheets. Use the worksheet as the first and default learning arrangement to keep the initial implementation simple. A worksheet must support both individual and collective checking, as well as homework-style submission and delayed feedback. Practice and homework describe didactical configurations; this does not prescribe whether they are represented by distinct content types. Do not implement sequential or adaptive navigation, interactive video or a general workflow engine merely in anticipation of future requirements.

The initial solution should demonstrate that:

1. A document without interactive elements renders normally without requiring learner responses.
2. A standalone multiple-choice or fill-in-the-gap exercise can be answered and explicitly checked, with feedback and retry behavior according to its authored settings.
3. The same exercise implementation can be used in a practice worksheet alongside other independently answerable exercises.
4. The same exercise implementation can be used in a homework worksheet to collect answers without prematurely revealing correctness or solutions, with document-level submission and subsequent feedback.
5. An open-ended exercise without an objectively correct answer can be answered and collected for later review or without correctness evaluation.
6. Current answers, applicable feedback and attempt counts can be restored; finite retry limits survive reloads. Changes are available to the host for saving. Preview interactions remain isolated.
7. Arrangement defaults apply to contained exercises, with author-configured exercise-level overrides.
8. Checking or retrying one exercise does not submit the document; submission transitions the entire document. Each editor instance has one root arrangement.
9. Collective checking evaluates only exercises configured for collective checking; exercises with individual-checking overrides remain unaffected. Each explicit evaluation increments the attempt count of the evaluated exercise.
10. A worksheet can serve as the default arrangement and support practice and homework behavior through authored settings.

These are acceptance scenarios derived from the agreed scope, not an ordered implementation plan. Collective checking is part of the initial implementation.

## 9. Remaining decisions

No unresolved product decision identified here blocks beginning the worksheet implementation. Resolve the following details when the corresponding behavior is designed:

1. **Collective checking details:** How should a collective check handle unanswered exercises or exercises that have exhausted their attempt limits?
2. **Retry counting details:** When is the persisted attempt counter reset for a genuinely new attempt session, rather than a reload or retry of the existing session? Reopening submitted documents remains a host workflow decision.
3. **Nested defaults (future):** How do policies inherit across nested arrangements, and what happens when settings conflict?
4. **Backward navigation (future):** If author-permitted navigation also allows earlier answers to change, should downstream answers be preserved, invalidated or reset? How should navigation resume within nested arrangements without storing a complete path history?

## 10. Implementation context and references

The current prototype already separates content, answers and feedback, associates responses with stable exercise IDs, and provides an `exercise()` abstraction with a grading function and mode-dependent renderer. Missing response and feedback records may be created during rendering. The November 16 demo instead holds learner preview answers and checking state locally in its components. These are existing implementation choices, not requirements for the new design.

The task is to reconcile reusable exercise behavior with arrangement-dependent interaction, durable learner responses and isolated preview state. Neither existing approach alone establishes the required semantics.

- `PROJECT.md` — product scope, lifecycle, host responsibilities and technical direction.
- `DESIGN.md` — learner UI patterns, preview isolation and surrounding learning-context policies.
- [Current prototype](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/src/current) — particularly `src/editor/editor.ts`, `src/schema/exercise.tsx` and its tests.
- [Content-types prototype](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/src/2026-11-16-demo-content-types) — reference for exercise authoring and learner UX; particularly `src/demo/preview/` and `FINDINGS.md`.
- [Different-modes prototype](https://github.com/serlo-editor/serlo-editor-experiments/tree/main/src/2026-11-15-demo-different-modes) — historical reference for separating authoring, answering and feedback.
