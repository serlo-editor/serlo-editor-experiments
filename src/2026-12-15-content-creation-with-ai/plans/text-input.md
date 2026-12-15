# Add Text Input

Add `src/blocks/text-input/TextInput.tsx` with type `text-input`. References: demo [authoring](../../2026-11-02-demo-version/src/editor/content/text-input.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/text.tsx).

- [ ] Let authors edit a rich-text prompt and add or remove accepted answers under **Richtige Antworten**. Explain that matching ignores case and repeated or surrounding whitespace; ignore blank draft answers.
- [ ] Give learners one labeled text field and store the response separately from accepted answers. Check nonblank input against any normalized accepted variant through the arrangement practice action. Blank input or an empty answer key is not checkable. Keep the key hidden while answering.
- [ ] Provide standalone authoring and learner support and a **Texteingabe** worksheet option. Cover two accepted variants, case and whitespace normalization, and an incorrect response with retry.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
