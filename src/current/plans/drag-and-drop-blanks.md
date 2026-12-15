# Add Drag-and-Drop Blanks

Add `src/blocks/drag-and-drop-blanks/DragAndDropBlanks.tsx` with type `drag-and-drop-blanks`. Build on [Fill in the Blank](../src/blocks/fill-in-the-blank/FillInTheBlank.tsx). References: demo [authoring](../../2026-11-02-demo-version/src/editor/content/blanks.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/blanks.tsx).

- [ ] Reuse gap authoring. Let authors add and remove distractor tags apart from the text.
- [ ] Render empty inline drop slots instead of solution prose, and mix solution chips and nonblank distractors in one pool with a stable order during an attempt. Give identical labels distinct chip IDs. Support dragging, keyboard or tap placement, and returning or moving placed chips. A chip can occupy only one gap.
- [ ] Store placements by gap and chip ID. Ignore stale IDs and reject drops from another exercise. Permit checking once at least one valid chip is placed; every gap must match its expected normalized text for a correct result, even when two chips have the same label.
- [ ] Provide standalone authoring and learner stories and a **Lückentext (Drag & Drop)** worksheet option. Cover duplicate labels, a distractor, and completing a response without dragging.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
