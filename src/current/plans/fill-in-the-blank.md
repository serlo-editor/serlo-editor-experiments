# Add Fill in the Blank

Add `src/blocks/fill-in-the-blank/FillInTheBlank.tsx` with type `fill-in-the-blank`. References: demo [gap authoring](../../2026-11-02-demo-version/src/editor/content/blanks.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/blanks.tsx).

- [ ] Extend the current rich-text field so authors can mark and unmark selected text using a labeled **Lücke** toggle. Make marked ranges visible while editing and preserve their identities through edits to surrounding prose. Keep this gap model reusable by [Drag-and-Drop Blanks](drag-and-drop-blanks.md).
- [ ] Replace each gap range with its own labeled text input in learner and review views. Never render the authored solution as learner-facing prose. Store answers by gap identity, not display position; ignore answers for removed gaps.
- [ ] Allow checking after at least one current gap has a nonblank answer. Compare normalized text per gap (ignore case and repeated or surrounding whitespace); incomplete responses are not fully correct. Show accessible per-gap feedback after checking.
- [ ] Provide standalone authoring and learner stories and a **Lückentext** worksheet option. Cover multiple gaps, including one whose solution has mixed formatting, and verify surrounding rich text still renders correctly.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
