# Worksheet interactivity implementation queue

[Decision record](../../../../learnings/2026-12-12-interactivity-solution3.md) · [Editor design guide](../../docs/DESIGN.md) · [Gallery and browser tests](../../docs/E2E_TESTS.md)

Implement one task per review. Each row gives the direct prerequisites; start with one ready task at a time. Mark a task **In review** and link its PR when handed off. Mark it **Done** only after review and merge, then mark the next task **Ready**. Update the decision record if a review changes agreed behavior.

| Task                                                                        | Depends on | Status      | PR  |
| --------------------------------------------------------------------------- | ---------- | ----------- | --- |
| [01 · Non-mutating record lookup](01-record-lookup.md)                      | —          | Done        | —   |
| [02 · Count schema](02-count-schema.md)                                     | —          | Done        | —   |
| [03 · Attempts and whole-document snapshots](03-document-snapshot.md)       | 02         | Ready       | —   |
| [04 · Batch writes](04-batch-writes.md)                                     | 03         | Queued      | —   |
| [05 · Exercise contract](05-exercise-contract.md)                           | 01         | Queued      | —   |
| [05a · Remove record `getOrCreate`](05a-remove-record-get-or-create.md)     | 05         | Queued      | —   |
| [06 · Multiple choice](06-multiple-choice.md)                               | 05a        | Queued      | —   |
| [07 · Worksheet root](07-worksheet-root.md)                                 | 06         | Queued      | —   |
| [08 · Worksheet policy controls](08-policy-controls.md)                     | 07         | Queued      | —   |
| [09 · Practice check rules](09-practice-rules.md)                           | 04, 05, 07 | Queued      | —   |
| [10 · Practice footer and review](10-practice-footer.md)                    | 08, 09     | Queued      | —   |
| [11 · Practice in SyncedEditorPreview](11-practice-preview.md)              | 10         | Queued      | —   |
| [11a · Single-element arrangements](../single-lement.md)                    | 11         | Implemented | —   |
| [12 · Open response](12-open-response.md)                                   | 11a        | Queued      | —   |
| [13 · Neutral confirmation](13-neutral-confirmation.md)                     | 10, 12     | Queued      | —   |
| [14 · Fill in the gaps](14-fill-gaps.md)                                    | 11a        | Queued      | —   |
| [15 · Host save notification](15-host-save-notification.md)                 | 04         | Queued      | —   |
| [16 · Host submission event](16-host-submission-event.md)                   | 03         | Queued      | —   |
| [17 · Submission footer and host example](17-submission-footer.md)          | 13–16      | Queued      | —   |
| [18 · Submission in SyncedEditorPreview](18-submission-preview.md)          | 17         | Queued      | —   |
| [19 · Mixed worksheet browser acceptance](19-mixed-worksheet-acceptance.md) | 13, 14     | Queued      | —   |

The code already contains the worksheet practice and preview prerequisites through 11, regardless of earlier review statuses. Task 11a preserves the worksheet format and adds the `single-element` root. Extend the shared arrangement code for neutral confirmation and submission; both roots use it. Host save/submission notifications and additional exercises remain separate tasks. Extend the shared element and preview learner-record schemas when adding an exercise type.

## Agent handoff

> Implement only the named task. Read its linked decision sections and verify its prerequisites. Keep the diff to the named scope; if a prerequisite is missing or the scope needs to grow, stop and explain. Report changed paths and check results, then stop at review.

Task paths are relative to `src/current/`. Keep specs beside the modules they cover and avoid unrelated refactors. Run the focused spec or story check named by the task, then run `bun run --cwd src/current --silent fix` from the repository root. For browser tests use the linked gallery guide. When handing off a UI task, include the gallery story ID and what to try.
