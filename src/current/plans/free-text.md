# Add Free Text

Add `src/blocks/free-text/FreeText.tsx` with type `free-text`. References: demo [authoring](../../2026-11-02-demo-version/src/editor/content/free-text.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/text.tsx).

- [ ] Let authors edit a rich-text prompt and set a nonnegative minimum character count. Explain that zero means no minimum beyond a nonblank response.
- [ ] Give learners a labeled multiline field and a live count of missing or entered characters. Require nonblank text that meets the minimum after trimming. Distinguish an in-progress answer from a submitted one, so entering valid text alone does not count as completion.
- [ ] Support **Abschicken** where local submission is appropriate, then acknowledge receipt without grading. Keep submitted answers read-only according to the activity’s permissions and allow reviewer comments in feedback mode. Do not count manual submission as an automatic practice attempt or make it depend on another exercise’s check action.
- [ ] Provide standalone authoring and learner stories and a **Freitext** worksheet option. Verify the minimum, submission without correctness feedback, and a mixed worksheet where automatically graded tasks can still be checked independently.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria). No automatic grading or host-level submission service is required.
