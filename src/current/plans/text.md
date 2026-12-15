# Verify the Text element in both arrangements

The demo’s [`TextContent`](../../2026-11-02-demo-version/src/editor/content/index.tsx) already maps to [`RichTextBlock`](../src/blocks/rich-text/RichTextBlock.tsx). Keep the existing `text` type; do not introduce a second text block or exercise schema.

- [ ] Verify that authors can edit paragraphs, headings, lists, bold, and italic in a `SingleElement` and in a worksheet item added via **Text**. Learners see the formatted content without authoring controls or an exercise footer caused by the text block.
- [ ] Verify that worksheet duplication preserves formatting and creates independently editable text. Extend existing story or test coverage only where these behaviors are missing.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria). Additional rich-text features are outside this task.
