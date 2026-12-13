# Interactivity: market and technical research

**Date:** 12 December 2026  
**Project:** Serlo Editor Framework  
**Scope:** Consolidation of earlier research against the interactivity problem and market landscape. References are retained from that research; this export does not independently re-verify product versions, URLs or capabilities.

## 1. Research question

How do existing educational authoring systems separate an interactive exercise from the learning arrangement in which it appears?

The same exercise type should support individual practice, collective worksheet checking, homework, interactive video and adaptive learning without separate exercise implementations for every arrangement.

Relevant dimensions:

- Authored exercise content, answer structure and evaluation logic.
- Author-controlled checking behavior: individual or collective.
- Evaluation versus feedback visibility versus submission.
- Retry limits and learner state restoration.
- Automatic, teacher and future AI-assisted feedback.
- Arrangement defaults, exercise-level exceptions and composition.
- External host integration, persistence and lifecycle.
- Accessible teacher-facing configuration and authentic learner preview.

Project context: `PROJECT.md`, `DESIGN.md`, `MARKET-LANDSCAPE.md` and `2026-12-06-interactivity-problem.md`.

**Evidence distinction:** Technical contracts and source code provide architectural evidence. Product help articles establish documented functionality, not necessarily internal implementation. Prospective implications for Serlo are design analysis, not findings about competitor internals. Unknown capabilities are not treated as absent.

## 2. Scope and priority

The landscape has 37 investigation units across clusters A–G. Earlier interactivity research examined all 25 units in A–D and all six units in E–F. Six general authoring references in G were deprioritized. Native Moodle Question Engine and QTI were investigated as additional technical references.

| Priority | System                 | Main investigation interest                                     |
| -------- | ---------------------- | --------------------------------------------------------------- |
| Highest  | H5P                    | Common exercise contract and compound content                   |
| Highest  | Moodle Question Engine | Exercise definitions versus behavior and attempts               |
| Highest  | BookWidgets            | Common question catalog across different arrangements           |
| Highest  | Formative              | Independent controls for checking, feedback and submission      |
| High     | schulKI                | Exercise-level authoring settings and contextual feedback       |
| High     | zebis.digital          | Document runtime versus external persistence                    |
| High     | Wizer                  | Worksheet submission and feedback lifecycle                     |
| High     | Xerte                  | Configurable attempts and feedback                              |
| High     | Wayground              | Same question content under different learning modes            |
| High     | LiaScript              | Declarative interactivity and learner state                     |
| High     | QTI                    | Declarative configuration, scoped policies and interoperability |

These are qualitative research priorities, not objective product-quality ratings. Shared H5P integrations are not separately counted as independent implementations.

## 3. Cluster A — Open editor systems

### 3.1 H5P / Lumi

**Pattern:** Self-contained reusable content types and compound content types sharing a question contract.

| Individual content examples | Compound arrangement examples |
| --------------------------- | ----------------------------- |
| Multiple Choice             | Column                        |
| Fill in the Blanks          | Question Set                  |
| Drag and Drop               | Course Presentation           |
| True/False                  | Interactive Video             |
| Essay                       | Branching Scenario            |

Compound content instantiates child content types, coordinates their behavior and specifies supported combinations in its semantics. This is constrained composition rather than arbitrary nesting.

The documented question contract includes operations conceptually represented as follows (illustrative TypeScript, not a literal interface):

```ts
interface Question {
  getAnswerGiven(): boolean
  getScore(): number
  getMaxScore(): number
  showSolutions(): void
  resetTask(): void
  getCurrentState(): unknown
  getXAPIData(): unknown
}
```

Actual support varies by content library and integration. State retrieval/restoration and xAPI reporting let the host integrate learner results and progress.

**Documented behavior:**

- Question Set can configure individual check buttons, retries and solution-display behavior, including parent-level overrides where supported.
- Interactive Video coordinates child activities and conditional navigation based on responses.
- Branching Scenario composes content and defines navigation.
- Content libraries retain exercise-specific state and implement their own capabilities.

**Serlo implications:**

- Adopt common exercise capabilities and arrangement-owned coordination.
- Maintain semantic restrictions on supported child types.
- Avoid implementing generic check, retry and feedback behavior separately for every exercise type.
- Distinguish parent-enforced overrides from Serlo's initial requirement for arrangement defaults with exercise-level exceptions.
- Copying authored exercises can replace shared content references; reusable implementations are still important.

Sources:

- [H5P technical overview](https://h5p.org/technical-overview)
- [Developer contracts](https://h5p.org/documentation/developers/contracts)
- [Question Set semantics](https://github.com/h5p/h5p-question-set/blob/master/semantics.json)
- [Column repository](https://github.com/h5p/h5p-column)
- [Branching Scenario semantics](https://github.com/h5p/h5p-branching-scenario/blob/master/semantics.json)
- [Lumi](https://lumi.education/)

Evidence: public technical contracts and source schemas; library-specific limits remain.

### 3.2 eXeLearning

**Pattern:** Document authoring with modular interactive components (iDevices).

iDevices cover quizzes, matching, interactive games, feedback and related educational functionality. Different components provide their own settings. SCORM-oriented assessment supports progress reporting.

**Serlo implications:** Semantic component boundaries are useful. A common interaction-policy architecture comparable to Moodle's was not established. Component-specific configuration alone does not demonstrate that exercise behavior can be reused across arrangements.

Sources: [iDevice catalog](https://exelearning.github.io/exelearning/elpx-format/idevices/catalog/), [Assessment and tracking](https://descargas.intef.es/cedec/exe_learning/Manuales/english_manual_406/html/assessment-and-tracking.html).

Evidence: documentation; no full runtime audit.

### 3.3 Xerte

**Pattern:** Configurable interactive page templates.

The documentation describes multiple-choice, quiz, gap-filling and matching activities. For applicable templates, authors configure attempts, feedback after attempts, detailed feedback after attempt exhaustion, and correctness requirements. Some exercises compare answers with model responses rather than automatically judging correctness. Tracking integrations include SCORM/xAPI.

**Serlo implications:** Feedback timing and attempt limits are distinct pedagogical concerns. Avoid requiring a different page type merely to change checking behavior.

Source: [Interactivity quiz page](https://xerte.org.uk/wiki/doku.php?id=interactivity_quiz_page).

Evidence: documented template behavior; shared runtime architecture not established.

### 3.4 LiaScript

**Pattern:** Declarative interactive Markdown interpreted by a runtime.

Example quiz:

```md
What is 2 + 2?

- [( )] 3
- [(X)] 4
- [( )] 5
```

The runtime renders interactive quizzes and can retain browser-local state. The lia-freeze extension adds a submission/review-link workflow beyond ordinary local quiz state.

**Serlo implications:** Declarative content can remain separate from learner responses. Local state and submission are different responsibilities. Do not require teachers to understand programming or Markdown to configure behavior.

Sources: [LiaScript](https://liascript.github.io/), [Lia Freeze quiz submission](https://liascript.github.io/blog/lia-freeze-quiz-submission-in-liascript/).

Evidence: public documentation and extension description; no detailed implementation audit.

## 4. Cluster B — Interactive document editors

### 4.1 BookWidgets

**Pattern:** Shared question catalog across worksheet, split worksheet, quiz and video quiz.

Earlier research identified 36 question types, 30 supporting automatic correction. Counts are point-in-time product claims.

| Arrangement     | Presentation                           |
| --------------- | -------------------------------------- |
| Worksheet       | Questions within a scrollable document |
| Split Worksheet | Reference content alongside questions  |
| Quiz            | Quiz-oriented presentation             |
| Video Quiz      | Questions associated with video        |

Documented controls include individual and collective correction, immediate feedback, delayed teacher feedback, open-ended answers, submission, and optional answer revision/resubmission.

**Serlo implications:** Closest document-authoring analogue. A common exercise catalog and document-level pedagogical settings need not expose technical abstractions to teachers. Correction and receipt of submitted work should remain distinguishable. Independent exercise overrides and internal implementation were not established.

Sources: [Question types](https://www.bookwidgets.com/question-types), [Correction and submission settings](https://api.bookwidgets.com/blog/2022/05/4-ways-to-keep-students-continue-learning-when-the-teacher-is-absent), [Evaluation options](https://api.bookwidgets.com/evaluation).

### 4.2 schulKI Documents

**Pattern:** Interactive blocks with exercise-specific authoring controls.

Document editor mixes explanatory content with selection questions, gap filling, ordering, matching, writing and reactions. Authors can configure available hints, solutions, points and multiple attempts per applicable exercise. AI-assisted evaluation can consider surrounding worksheet context.

**Serlo implications:** Preserve low-friction exercise-specific settings. Contextual AI feedback may eventually use neighboring educational content. Relationship between document defaults and exercise-level settings was not established.

Source: [schulKI Documents](https://schulki.de/about/documents).

### 4.3 zebis.digital

**Pattern:** Interactive document runtime with optional external learning management.

Learners can save current progress anonymously, restore it using a learning code and export results. Integration with LearningView enables automatic saving and teacher access to progress.

Conceptual responsibility split (not a verified internal diagram):

```text
zebis.digital: content, learner interaction, current learner state
                           |
                           v
LearningView: assignment, persistence, teacher overview
```

**Serlo implications:** Strong reference for embedding interactive content without owning the full learning-management workflow. Native tasks and external H5P/LearningApps components coexist.

Sources: [zebis.digital documentation](https://zebis.digital/start/P446BX), [Example/documentation of learning functionality](https://zebis.digital/start/MRM33R/67d04ffae87aeabe7e0a9fb0), [LearningView partnership](https://www.zebis.ch/news/zebis-und-learningview-vertiefen-zusammenarbeit).

### 4.4 Wizer

**Pattern:** Worksheet plus assignment, submission and feedback workflow.

Documented workflow:

```text
Answer -> save progress -> submit -> teacher review
       -> release feedback -> optional whole-worksheet retake
```

Teachers can disable automatic feedback, inspect responses, provide manual feedback and enable a retake. Intermediate progress can be saved before submission.

**Serlo implications:** Explicit workflow stages and separate feedback visibility are useful. Unlike Serlo's intended author-controlled behavior, some policies in Wizer are configured at assignment time. A host should handle submission and teacher workflow.

Source: [Finding student work and answers](https://wizer.crisp.help/en/article/find-students-workanswers-5z16gw/).

### 4.5 Liveworksheets

**Pattern:** Interactive fields added to worksheets with configurable completion actions.

Worksheet-sharing options allow learner self-check, sending answers to a teacher, suppressing correctness information and showing solutions at completion. Workbooks support answer storage and teacher feedback.

**Serlo implications:** Simple document-level action controls. Avoid treating checking and sending answers as one indistinguishable operation.

Source: [Create worksheet link](https://www.liveworksheets.com/help/using-liveworksheet/teacher-account-worksheets/create-worksheet-link).

### 4.6 eduki Interactive

**Pattern:** Multi-page interactive material assigned as a learning unit.

Authors combine content blocks and questions across pages. Distribution as learning units enables teacher inspection of responses and attempts.

**Serlo implications:** Separate authoring and distribution. Precise collective checking, retry-limit and feedback-release capabilities remained unverified.

Source: [Interactives erstellen](https://help.eduki.com/hc/de/articles/10198080101906-Interactives-erstellen).

### 4.7 fobizz

**Pattern:** Block-based worksheet authoring combining native questions and external components.

Supports interactive questions, online submission/evaluation and integration of H5P and to teach exercises.

**Serlo implications:** Hybrid documents can incorporate independent components without necessarily forcing all components into one internal model. Whether embedded and native content share uniform interaction settings was not established.

Sources: [Worksheets](https://app.fobizz.com/worksheet/info), [H5P and iframe integration](https://app.fobizz.com/de/help/articles/440-h5p-integration-iframes-arbeitsblatt-tafel-webseite).

### 4.8 Teachino

**Pattern:** Exercise-level response submission with AI-assisted feedback.

Supports open answer, single choice, multiple choice and chatbot activities. Learners can send individual answers for AI feedback.

**Serlo implications:** Future asynchronous feedback capability, especially for open-ended responses. AI should not be required for completing an activity.

Source: [Interaktive Materialien](https://help.teachino.io/docs/funktionen/interaktive-materialien).

**Evidence for cluster B:** Product documentation. No internal source-code verification or authenticated editor testing for these commercial products.

## 5. Cluster C — Interactive exercises and assessment

### 5.1 Formative

**Pattern:** Separate controls over evaluation, feedback visibility, response editing, presentation and submission.

| Setting                          | Documented options in earlier research               |
| -------------------------------- | ---------------------------------------------------- |
| Score visibility                 | Immediately, after submission, after closure, hidden |
| Correct-answer visibility        | After submission, after closure, hidden              |
| Individual checking attempts     | 1, 2, 3, unlimited                                   |
| Editing submitted responses      | Allowed or prohibited                                |
| Document access after submission | Visible or hidden                                    |
| Presentation                     | Continuous or one item per page                      |
| Retakes                          | Separately configurable                              |

Applicable checking attempts are counted and answers lock when the checking limit is exhausted. Editing a submitted answer and beginning a new activity attempt are distinct.

**Serlo implications:** Strong product-level reference for independent action semantics. Avoid exposing arbitrary combinations without compatibility validation. The editor need not duplicate host-managed lifecycle states or release rules.

Sources: [Additional assignment settings](https://help.formative.com/en/articles/6198528-additional-assign-settings), [Retakes and multiple attempts](https://help.formative.com/en/articles/4649317-enable-retakes-multiple-attempts-in-formative).

### 5.2 Wayground (Quizizz)

Same question resources can be delivered through different practice, accuracy and testing modes. Session options configure feedback and reattempts.

**Serlo implication:** Named behavior profiles are useful teacher-facing presets independent of exercise type.

Source: [Session settings](https://help.wayground.com/support/solutions/articles/158000404930).

### 5.3 Classtime

Session settings control solution visibility and permission for repeated attempts.

**Serlo implication:** Checking, retries and feedback are independently meaningful settings.

Source: [Customize assessment with session settings](https://help.classtime.com/en/articles/37841-customize-your-assessment-with-session-settings).

### 5.4 LearningApps

Standalone activities can be assembled into collections. Collections provide completion feedback; embedding integration can report completion.

**Serlo implication:** Common child-to-parent completion signals support arrangement coordination. Reusable completion is not equivalent to correctness.

Source: [Collections](https://learningapps.org/collectionDescription.php).

### 5.5 LearningSnacks

Sequential conversational activities provide answer-dependent feedback and repeated questioning.

**Serlo implication:** Conditional progression and retry behavior can belong to a sequence rather than individual response renderer.

Source: [Universität Ulm: LearningSnacks](https://www.uni-ulm.de/einrichtungen/zfl/projekte/das-klassenbuechle/aktuelle-ausgabe/learningsnacks/).

### 5.6 QuizAcademy

Questions from quiz collections can be used in learning sessions and examination arrangements.

**Serlo implication:** Common question formats can support different educational contexts. Shared question references are not required for Serlo if copying meets product needs.

Source: [QuizAcademy exams](https://quizacademy.de/akademie/examen/).

### 5.7 Wordwall

Authored material can be transformed into different compatible activity templates. Assignments collect learner results.

**Serlo implication:** Content and presentation can be separate dimensions. Template compatibility matters; not every response format fits every activity.

Source: [Wordwall features](https://wordwall.net/features).

### 5.8 Kahoot

The same authored kahoot can be delivered through assigned quizzes and self-study modes.

**Serlo implication:** Separate content from runtime modes.

Source: [Assign a kahoot](https://support.kahoot.com/hc/en-us/articles/360039411334-How-to-assign-a-kahoot-in-web-platform).

### 5.9 Educaplay

Self-evaluating educational games have game-specific settings and external reporting integrations.

**Serlo implication:** Host integration and completion reporting are useful; game-specific behavior need not become a universal policy system.

Source: [Educaplay research](https://www.educaplay.com/research/).

**Evidence for cluster C:** Documented functionality; internal architecture not established.

## 6. Cluster D — Specialized learning formats

| Product                     | Earlier finding                                                                                                | Serlo implication                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Genially                    | Interactive question actions can depend on responses, including correct/incorrect outcomes where supported.    | Arrangement-owned conditional navigation.                     |
| Nearpod                     | Same lesson can be delivered with teacher-controlled or learner-paced progression and multiple activity types. | Separate presentation, pacing and exercise semantics.         |
| GeoGebra                    | Assign existing resources and monitor activity progress.                                                       | Specialized interactive content with host-level coordination. |
| Kompetenzwerkstatt / Leando | Vocational learning and working tasks organized in phases with materials and result documentation.             | Learning paths and contextual workflow.                       |

Sources:

- [Genially: interactive questions](https://help.genially.com/en_us/interactive-questions-on-genially-H1_tCj1en)
- [Nearpod FAQ](https://nearpod.com/frequently-asked-questions/)
- [Assign GeoGebra resources](https://help.geogebra.org/hc/en-us/articles/8828154551965-Assign-GeoGebra-Resources)
- [Leando Aufgaben-Manager](https://leando.de/qualifizierung/der-aufgaben-manager), [earlier article reference](https://leando.de/artikel/779109a7-0949-4874-9e00-96ff761f879e)

## 7. Cluster E — AI-assisted material creation

| Product               | Earlier finding                                                                    | Serlo implication                                                                  |
| --------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| to teach              | Generates exercises and worksheets, including interactive H5P output.              | Relevant authoring workflow; H5P output is not an independent interaction runtime. |
| MagicSchool           | Teacher-configured student rooms provide task-specific AI assistance and feedback. | Future AI-assisted learner response support.                                       |
| cornelsen.ai          | AI-supported correction of student texts and homework.                             | Future feedback generation.                                                        |
| Muki (meinUnterricht) | Generates exercises and materials for further authoring.                           | No comparable learner runtime established; lower priority for this problem.        |

Sources:

- [to teach exercises](https://to-teach.ai/use-case/en/exercises)
- [MagicSchool FAQ](https://www.magicschool.ai/faq)
- [cornelsen.ai](https://www.cornelsen.de/digital/ai)
- [Muki features](https://hilfe.meinunterricht.de/de/articles/667917-mit-welchen-funktionen-arbeitet-muki)

## 8. Cluster F — Traditional teaching-material authoring

| Product                           | Earlier finding                                                                                        | Serlo implication                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Worksheet Crafter / Worksheet Go! | Digital worksheets provide explicit learner self-checking.                                             | Simple controls and low-friction learner experience. |
| tutory                            | Digital worksheets support self-checking during or after completion and external submission workflows. | Checking timing and submission remain distinct.      |

Sources: [Worksheet Go! manual](https://www.getschoolcraft.com/usermanual/de/hid_prg_ui_worksheet_go.html), [tutory: Digitales Arbeitsblatt](https://faq.tutory.de/de/Editor/DigitalesAB).

## 9. Cluster G — General authoring UX

These six references were deliberately not investigated in depth for the exercise-interaction problem. They remain relevant for broader authoring UX.

| Product                                                          | Relevant UX angle from market landscape       |
| ---------------------------------------------------------------- | --------------------------------------------- |
| [Canva](https://www.canva.com/education/)                        | Contextual editing, templates and toolbars    |
| [Notion](https://www.notion.so/)                                 | Block insertion, nesting and selection        |
| [PowerPoint](https://www.microsoft.com/microsoft-365/powerpoint) | Selection and contextual tool organization    |
| [Book Creator](https://bookcreator.com/)                         | Accessible multimedia authoring               |
| [TaskCards](https://www.taskcards.de/)                           | Content organization                          |
| [Padlet](https://padlet.com/)                                    | Insertion, grouping and collaborative content |

No conclusion about their complete educational interaction capabilities is implied by deprioritization.

## 10. Additional reference — Native Moodle Question Engine

**Pattern:** Separate question definitions, interaction behaviors, attempts and display options.

This is independent of Moodle's H5P integration and arguably the most directly relevant documented technical architecture.

| Moodle abstraction         | Responsibility                                    |
| -------------------------- | ------------------------------------------------- |
| question_definition        | Authored question and evaluation logic            |
| question_behaviour         | Learner interaction rules                         |
| question_attempt           | State of an attempted question                    |
| question_attempt_step      | Individual state transition                       |
| question_usage_by_activity | Collection of attempted questions                 |
| question_display_options   | Visibility of responses, correctness and feedback |

Conceptual model:

```text
Question definition + Question behaviour + Question attempt
                        |
                        v
                 Question engine
                        |
                        v
                  Rendered question
```

Documented behaviors:

| Behavior                        | Experience                                   |
| ------------------------------- | -------------------------------------------- |
| Deferred feedback               | Answer questions, submit quiz, then evaluate |
| Immediate feedback              | Check individual questions                   |
| Interactive with multiple tries | Check, receive feedback/hints, try again     |
| Adaptive mode                   | Repeated evaluation within a question        |
| Manual grading                  | Teacher evaluates responses                  |
| Review options                  | Control visibility of evaluation results     |

The same question type supports different behaviors. Attempt steps record interaction history, supporting detailed replay and regrading.

**Serlo implications:** Adopt responsibility separation between exercise specifics, checking rules and current learner state. Avoid full attempt history, formal grading infrastructure, behavior-plugin framework and redundant review lifecycle; host mode can control review visibility.

Sources:

- [Moodle Questions API](https://moodledev.io/docs/6.0/apis/subsystems/question)
- [Question behaviours](https://docs.moodle.org/405/en/Question_behaviours)
- [Overview of the question engine](https://docs.moodle.org/dev/Overview_of_the_Moodle_question_engine)
- [Developing a question behaviour](https://docs.moodle.org/2x/ca/Developing_a_Question_Behaviour)

Evidence: documented architecture; no comprehensive source audit. Legacy developer documentation may not reflect every detail of current Moodle versions.

## 11. Additional reference — 1EdTech QTI

**Pattern:** Declarative assessment items, interactions, processing, scoped controls and conditional navigation.

QTI is an interoperability standard, not a product runtime.

| Concept              | Responsibility                                     |
| -------------------- | -------------------------------------------------- |
| Assessment item      | Authored question                                  |
| Interaction          | Learner input                                      |
| Response declaration | Learner response structure                         |
| Response processing  | Evaluation                                         |
| Outcome declaration  | Evaluation result                                  |
| Item session control | Attempts, feedback, review and solution visibility |
| Assessment section   | Composition                                        |
| Branch rules         | Conditional progression                            |

Item-session settings can define controls at multiple scopes. Branch rules enable navigation according to outcomes, subject to the standard's constraints.

**Serlo implications:** Distinguish response structure, evaluation, policies and arrangement coordination. Use constrained configuration and scoped inheritance where needed. Do not implement the complete QTI specification.

Sources: [QTI information model](https://www.imsglobal.org/sites/default/files/spec/qti/v3/info/index.html), [Implementation guide](https://www.imsglobal.org/spec/qti/v3p0/impl), [Conformance specification](https://www.imsglobal.org/spec/qti/v3p0/conf).

## 12. Cross-product capability matrix

Consolidated from earlier research. **Y** = documented relevant capability; **P** = partial or analogous; **?** = not established. A question mark is not evidence that functionality is unavailable. Product-level support is not proof of a shared internal architecture. QTI describes semantics rather than a working runtime.

| Capability                 | H5P | Moodle | BookWidgets | Formative | schulKI | Wizer | QTI |
| -------------------------- | --- | ------ | ----------- | --------- | ------- | ----- | --- |
| Reusable exercise types    | Y   | Y      | Y           | Y         | ?       | ?     | Y   |
| Multiple arrangements      | Y   | P      | Y           | Y         | P       | P     | Y   |
| Individual checking        | Y   | Y      | Y           | Y         | P       | ?     | Y   |
| Collective checking        | P   | Y      | Y           | P         | ?       | P     | Y   |
| Delayed feedback           | P   | Y      | Y           | Y         | ?       | Y     | Y   |
| Manual feedback            | P   | Y      | Y           | Y         | ?       | Y     | P   |
| Finite individual attempts | P   | Y      | ?           | Y         | P       | ?     | Y   |
| Arrangement-level policy   | Y   | Y      | Y           | Y         | ?       | Y     | Y   |
| Exercise-level overrides   | P   | P      | ?           | ?         | P       | ?     | Y   |
| State restoration          | Y   | Y      | ?           | ?         | ?       | Y     | P   |
| Nested arrangements        | Y   | ?      | ?           | ?         | ?       | ?     | Y   |
| Conditional progression    | Y   | P      | ?           | ?         | ?       | ?     | Y   |
| Host integration           | Y   | P      | Y           | P         | ?       | Y     | Y   |

**Main finding:** No investigated system was verified to satisfy all Serlo requirements simultaneously. Established solutions exist for individual aspects. The most useful approach combines their lessons without copying all their infrastructure.

## 13. Research synthesis

| Pattern                                            | Reference                                       | Advantage                                         | Cost / limitation                                                                                               |
| -------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Self-contained components with common capabilities | H5P                                             | Encapsulation, composition                        | Generic behavior may be duplicated across components; parent overrides can conflict with author-level settings. |
| Separate behavior engine                           | Moodle                                          | Question logic independent of workflow            | More abstraction and attempt-state complexity.                                                                  |
| Arrangement-level settings                         | BookWidgets, Formative                          | Discoverable teacher UX                           | Must handle exceptions and invalid configurations.                                                              |
| Scoped declarative session controls                | QTI                                             | Composition and policy inheritance                | Risk of overly broad generic assessment framework.                                                              |
| External learning management                       | zebis.digital, Wizer                            | Authoring and interaction versus teacher workflow | Host must own persistence and integration semantics.                                                            |
| Conditional progression                            | H5P Interactive Video, Genially, LearningSnacks | Response-dependent navigation                     | Arrangements need stable outcome and completion semantics.                                                      |
| Declarative interactive documents                  | LiaScript                                       | Content independent of runtime state              | Technical authoring syntax may not fit teachers.                                                                |

Cross-cutting observations:

1. **Evaluation, feedback and submission are different actions.** Formative, BookWidgets, Moodle and Wizer provide particularly relevant workflow examples.
2. **Exercise behavior should not depend solely on document presentation.** Different modes and arrangements can use common question types.
3. **Arrangement coordination is distinct from exercise-specific grading.** H5P compound types and QTI sections illustrate scope.
4. **Automatic feedback is not always possible.** Open-ended questions and model-answer comparisons require explicit capabilities.
5. **Current state is enough for initial Serlo needs.** Moodle's comprehensive attempt history is valuable elsewhere but exceeds current scope.
6. **Host integration is a separate concern.** Saving, identity, assignment and access to feedback need not belong to an embeddable editor.
7. **Teachers need pedagogical settings, not framework terminology.** Common presets and contextual exercise settings are preferable to an unvalidated matrix of technical flags.
8. **Hiding answer keys in UI is not security.** If the client receives correct answers or unreleased feedback, UI restrictions are not a confidentiality boundary. Secure assessment would require separate host-side controls.

## 14. Architecture implications for Serlo

The original research suggested a shared interaction controller with arrangement-owned coordination, scoped policies and a learner session. Subsequent project clarification simplifies that architecture:

- Host determines editor mode. In feedback-view mode, the editor may display supplied feedback. No extra feedback-release state or editor-owned submission lifecycle is necessary.
- Authored exercises are copied, not shared by reference. Copying produces independent content and settings. Shared _exercise-type implementations_ remain useful.
- Preserve existing content, answers and feedback sections. Add attempt counts where necessary.
- Extend existing exercise factory with common settings, answer detection and explicit evaluation capability.
- Use small shared checking/retry functions rather than a universal controller, plugin system or workflow engine.
- Worksheet coordinates collective checking within its semantic content scope; future arrangements own progression.
- Preview uses isolated learner data and the same runtime operations.

The companion design proposal, `INTERACTIVITY-SOLUTION.md`, records the current simplified approach. Market evidence does not settle every remaining design decision.

### Initial implementation scenario

One worksheet contains four exercises:

| Exercise           | Interaction                                |
| ------------------ | ------------------------------------------ |
| A: multiple choice | Individual checking                        |
| B: multiple choice | Collective checking, finite attempts       |
| C: gap filling     | Collective checking, finite attempts       |
| D: open response   | Teacher feedback following host submission |

A and B use identical exercise-type implementations. Collective checking ignores A and D. Host can change mode to review supplied feedback without creating a second lifecycle mechanism inside the editor.

### Remaining design decisions

- Live inheritance of worksheet defaults versus copying defaults at insertion and explicit bulk changes. The problem document initially favors defaults with exercise-specific overrides; insertion defaults change propagation semantics.
- Lock an evaluated response until retry, or allow editing with feedback invalidation.
- Which exercises are eligible during collective checking: unanswered, already checked, exhausted attempts.
- Whether teacher evaluation consumes a finite attempt; editing feedback is distinct from evaluation.
- How to handle stale feedback when the host reopens a submission.
- How to restore current learner state without restoring unintended old session data.
- Compatibility validation for exercises without automatic evaluation.
- Later navigation outcomes and nested arrangement boundaries.
- Collective evaluation failure semantics and host integration responsibilities.

These are proposed decisions, not competitor findings or approved project requirements.

## 15. Research limitations and next investigations

- Product descriptions derive from earlier public research. Commercial editor sessions were not authenticated or tested.
- H5P, Moodle and QTI supply technical specifications; most commercial products supply only user-facing descriptions.
- Product settings can vary by version, activity type, assignment mode and subscription tier.
- Earlier source URLs are preserved for follow-up, not revalidated for this export.
- No complete audit of current Serlo schema, store or tests was performed in the market research.
- The initial priority scores were subjective assessments of research relevance, not measured confidence or product quality; this report uses qualitative priorities instead.
- Shared integrations and ecosystems do not establish that whole products have identical implementations.
- Cluster G was not examined in depth for interactivity; no negative conclusion is justified.
- Market reach statistics already appear in the separate `MARKET-LANDSCAPE.md`; they are not duplicated here because they do not establish interactivity capabilities.

Highest-value follow-up:

1. Study H5P Question Set, Column and Interactive Video implementations for child contract and coordination details.
2. Study Moodle Question Engine for exact definition/behavior/attempt boundaries, avoiding unrelated assessment infrastructure.
3. Test BookWidgets and Formative authoring and learner flows where access is available, particularly mixed individual/collective checking, retry limits and feedback visibility.
4. Prototype Serlo's mixed worksheet with existing exercise types, persistent attempt counts and host-controlled modes.
5. Verify open questions about worksheet defaults and exercise overrides through teacher-facing authoring examples.
