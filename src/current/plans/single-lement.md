# Single-element learning arrangements

## Goal

Allow the editor to present either a worksheet or one standalone block as a learning arrangement. Both use the same authoring workspace, learner preview and interaction behavior.

- A single exercise has exercise settings and one arrangement-level learner action.
- A single rich-text block has the same left/right workspace and preview, but no exercise settings or learner action.
- A worksheet keeps its list-editing controls and existing saved format.

This extends the [worksheet interactivity decision](../../../learnings/2026-12-12-interactivity-solution3.md), which originally represented a standalone exercise as a one-item worksheet. The generic editor and individual block definitions remain independent of arrangement policy.

## Current state

`Worksheet.tsx` currently owns the workspace, disposable preview editor, practice coordination and reading layout. Its practice rules already operate on a list of bound items. `worksheet/items.ts` defines the supported child union: rich text and multiple choice.

`exercise()` exposes `inspect` and `supportsEvaluation`. Exercise participation is distinct from automatic evaluation: future open responses need interaction settings even though they cannot be automatically evaluated. Rich text is not an exercise.

The practice check flow exists. Open-response confirmation, submission actions and host notifications are still future work; see the [interactivity queue](worksheet-interactivity/README.md). Check the code when establishing prerequisites, as queue statuses may lag implementation.

## Design

### Two concrete roots

Use ordinary block definitions, not an arrangement framework:

```ts
// Illustrative snapshots; block-specific fields omitted.
{ id, type: "worksheet", policy, items: [element, ...] }
{ id, type: "single-element", policy, element }
```

Extract the existing worksheet child union into a shared element schema and use it in both roots. Keep the worksheet's ordered `items` snapshot, item operations and IDs unchanged. `SingleElement` stores exactly one supported block.

Both roots use the existing policy schema. A non-exercise single element stores the default policy but does not show or use it. If a worksheet has no exercises, hide its policy control without changing the saved value; if an exercise is added later, show the preserved value. Use an arrangement-neutral label such as **Bearbeitungsmodus**.

### Shared coordination

Extract the existing workspace, preview owner, practice/reading rendering and interaction rules from the worksheet into shared arrangement code. Pass it the bound items and policy. Detect exercises using their existing definition capability, not a switch on block types. Keep practice review state local to the rendered arrangement.

Keep worksheet-specific insertion, deletion, duplication, movement, cards and empty-state UI in the worksheet. `SingleElement` renders its block directly in the authoring pane, without list controls. Do not add a registry, new editor mode, context, session object or policy on individual blocks.

In learner mode, a non-exercise arrangement renders without a footer or learner-data writes. A single multiple-choice exercise uses the same check, review, retry and exhaustion behavior as a worksheet. Do not implement or advertise confirmation or submission as part of this extraction.

### Preview

Continue using `SyncedEditorPreview` for layout, scroll synchronization and resetting the preview subtree. Generalize the existing disposable preview owner to create an in-memory editor from the actual arrangement schema and authored snapshot. Supply answer and feedback schemas covering the supported exercises; currently that means multiple choice. Extend them when additional exercise types are implemented.

Preserve the current lifecycle:

- Authored changes recreate the preview attempt and update the preview.
- Reset clears the preview's answers, feedback, attempts and local review state without resetting authoring.
- Dispose replaced and unmounted preview editors.
- Never use real learner data or host persistence/submission callbacks in preview.
- Preserve matching `data-id` anchors in both panes, including for a standalone block.

Keep the reset button for text-only preview. Retain the type relationship between a root schema and its snapshot rather than using casts to conceal a mismatch. Leave `SyncedEditorPreview` unchanged unless a concrete need emerges.

### Stories

Use `SingleElement` in rich-text and multiple-choice authoring stories so that the preview demonstrates production behavior. Switching story mode should keep the same arrangement. Retain focused bare-block stories where useful. Add a story helper only if it removes actual duplication; feedback scenarios must still be able to supply initial learner records.

## Implementation sequence

1. **Share the element schema.** Extract the current child union; retain worksheet item ordering and snapshot compatibility. Run the worksheet items spec.
2. **Extract shared coordination.** Move existing practice and preview behavior into shared code while keeping worksheet list editing local. Hide the text-only worksheet policy control and update its label. Verify worksheet behavior and preview isolation before adding the second root.
3. **Add `SingleElement`.** Compose one shared element and the existing policy. Reuse shared authoring workspace, learner rendering and preview. Export the root where consumers need it.
4. **Update stories and tests.** Wrap relevant authoring stories, adjust affected mode-switching and selectors, and retain lower-level stories where useful.
5. **Update the decision record and queue.** Record the new root and implementation order. Continue open-response confirmation, submission, host notifications and additional exercises in their own tasks, implementing arrangement-level behavior once for both roots.

Existing worksheet documents require no migration. Conversion between roots and moving learner data between documents are outside this plan. Learner records remain keyed by the exercise ID, not the arrangement ID.

## Verification

- Worksheet snapshots, item order, IDs, list editing, practice attempts, exhaustion, feedback and preview reset remain correct. A text-only worksheet has no policy control or learner footer; adding an exercise reveals its preserved policy.
- A single rich-text arrangement round-trips content and IDs and shows live authoring/preview without policy controls, learner footer or learner-data writes.
- A single multiple-choice arrangement shows policy controls and the real learner practice flow. Checking, continuing, exhaustion and reload match worksheet behavior; records use the exercise ID.
- Author edits update preview. Preview checking and reset cannot change real answers, feedback, attempts or host callbacks. Reset also clears preview review state. Verify scroll anchors and responsive layout.
- Update browser expectations that assumed a standalone multiple-choice learner story had no button. Scope selectors to authoring or preview when both panes contain similar content.
- Run focused specs and relevant gallery browser tests using `docs/E2E_TESTS.md`, then `bun run --cwd src/current --silent fix` from the repository root. Report optional check failures without troubleshooting them.
