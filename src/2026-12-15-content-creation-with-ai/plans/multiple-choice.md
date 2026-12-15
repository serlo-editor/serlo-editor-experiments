# Verify the Multiple Choice element in both arrangements

[`MultipleChoice`](../src/blocks/multiple-choice/MultipleChoice.tsx) already implements the demo’s [choice authoring](../../2026-11-02-demo-version/src/editor/content/choice.tsx) and [learner interaction](../../2026-11-02-demo-version/src/demo/preview/choice.tsx) in the current architecture. Keep the existing `multiple-choice` type, including its plain-text option fields.

- [ ] Verify that authors can edit a prompt, manage options, and independently mark several options correct in `SingleElement` and in an item added via **Multiple Choice** in the worksheet picker.
- [ ] Verify that blank draft options are hidden, learners can choose several options, and checking succeeds only for the exact visible correct set. Review must not expose unselected solutions by default.
- [ ] Verify that a duplicated worksheet item has independent option and response identities. Extend existing coverage only where these behaviors are missing.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria). Do not add a second block or change working behavior to match demo internals.
