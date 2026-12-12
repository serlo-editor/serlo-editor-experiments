# Interactivity — one checkbox for the whole exercise

## Implementation brief

Extend `Editor` and `exercise()`. Treat the entire worksheet as one exercise with multiple items. A standalone exercise is a worksheet with one item.

Render **one “Check answers” checkbox** below all items. Checking it grades all automatically gradable items together, shows feedback beside each answer and consumes **one attempt for the whole worksheet**. Never render checkboxes for grading individual items. This does not change answer inputs such as multiple-choice options.

```text
1. What is 2 + 2?                  [ 4      ]
2. Berlin is the capital of ___.   [ France ]
3. Explain your reasoning.         [ ...    ]

☐ Check answers                     0 of 2 attempts used
```

After checking:

```text
1. What is 2 + 2?                  [ 4      ]  Correct
2. Berlin is the capital of ___.   [ France ]  Incorrect
3. Explain your reasoning.         [ ...    ]

☑ Check answers                     1 of 2 attempts used
[Try again]
```

## Responsibilities

- **Worksheet** owns the checkbox, attempt limit and retry action. No item-level settings, inheritance, overrides or individual checking path.
- **Exercise type** defines content, answer and feedback schemas, `hasAnswer()`, optional `grade()` and rendering. Omit `grade()` for items such as open responses.
- **Editor** holds learner data and enforces permissions on writes, not just in the UI.
- **Host LMS** owns persistence, submission, review, feedback release and editor mode. Checking never submits. Submitting never grades.

## Settings and state

Store `maxAttempts` once on the worksheet: a positive integer or `"unlimited"`. Omit it to collect answers without learner checking. Teacher review and submission are independent of this setting.

Persist these learner data across reloads:

| Data | Scope | Initial value |
| --- | --- | --- |
| Current answers | By item ID | Empty |
| Automatic evaluations for the current attempt | By item ID | Empty |
| Teacher feedback | By item ID, separate from automatic evaluations | Empty |
| Attempts used | One count for the worksheet | `0` |

Derive the checkbox state from the presence of automatic evaluations. Do not store `isChecked`, permissions or attempt history. Teacher comments never mark the checkbox as checked.

## Behavior

Use the worksheet's document content, not mounted components, to find items with `grade()`. Call these **gradable items**. Hide the checkbox when checking is off, there are no gradable items or the host does not permit answering.

| State | Checkbox | Gradable answers | Retry |
| --- | --- | --- | --- |
| Any gradable answer missing | Unchecked, disabled | Editable | Hidden |
| All gradable answers present | Unchecked, enabled | Editable | Hidden |
| Checked, attempts left | Checked, disabled | Locked | Show “Try again” |
| Checked, limit reached | Checked, disabled | Locked | Hidden |

Require all gradable answers before checking so learners cannot spend a shared attempt on an incomplete set. Items without `grade()` never block checking, receive automatic feedback or get cleared on retry. They remain editable while the host permits answering.

## Operations

Implement two worksheet operations. Use the same permission rules for rendering and for executing each operation. Pseudocode:

```text
checkAnswers():
  return unless answering is allowed, checking is enabled and attempts remain
  return if already checked or there are no gradable items
  return if any gradable item has no answer or fails hasAnswer()

  grade every gradable answer and validate all results before writing
  if any grading fails, leave learner data unchanged
  commit together:
    store automatic evaluations by item ID
    increment worksheet attempts used by one

retry():
  return unless answering is allowed, checking is enabled and attempts remain
  return unless already checked

  commit together:
    clear answers for gradable items
    clear automatic evaluations
    keep the worksheet attempt count unchanged
```

Only **Try again** resets the checkbox. Editing, rendering, reloading, viewing feedback and retrying never trigger grading or consume attempts. Preview uses the same operations with isolated learner data and no real persistence or submission callbacks.

## Acceptance example

Use the three items above with `maxAttempts: 2`.

1. Answer only item 1. The single checkbox stays disabled.
2. Answer item 2. The checkbox becomes enabled even if item 3 is blank.
3. Check once. Both results appear, both graded answers lock and the count becomes **1**, not 2. Repeating the operation or reloading changes nothing.
4. Enter text for item 3, then choose **Try again**. Items 1 and 2 reset, item 3 keeps its text and the count stays at 1.
5. Answer items 1 and 2 and check again. The count becomes 2. The checkbox stays checked and disabled, and no retry is available.
