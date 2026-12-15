# Add Single Choice

Add `src/blocks/single-choice/SingleChoice.tsx` with type `single-choice`. References: demo [authoring](../../2026-11-02-demo-version/src/editor/content/choice.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/choice.tsx). Follow current Multiple Choice conventions for prompt, option rows, stable option IDs, and comments.

- [ ] Let authors add and remove options and designate a single correct option. Marking a different one clears the previous designation. Hide blank drafts from learners; do not grade a draft that has no unique visible correct option.
- [ ] Render a native radio group per exercise. Store at most one selected option ID; changing the selection replaces the previous one. Only a selected, visible option is eligible for checking. Show the result in review without revealing unselected solutions by default.
- [ ] Provide standalone authoring and learner stories, and add **Single Choice** to the worksheet picker. Verify two instances do not share radio selection, including after duplication; current Multiple Choice behavior stays unchanged.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
