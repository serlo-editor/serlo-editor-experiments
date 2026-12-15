# Add Image Drag and Drop

Add `src/blocks/image-drag-and-drop/ImageDragAndDrop.tsx` with type `image-drag-and-drop`. References: demo [authoring](../../2026-11-02-demo-version/src/editor/content/image-drag-and-drop.tsx) and [learner view](../../2026-11-02-demo-version/src/demo/preview/image-drag-and-drop.tsx).

- [ ] Let authors edit a prompt and image source (or use a blank canvas), create and move bounded percentage-based zones, edit zone titles and expected answers, toggle zone visibility, and add distractors. Provide a keyboard path for editing zones. Start with a URL; importing the demo’s upload and Pixabay services is outside this task.
- [ ] Scale zones with the canvas and show or hide their visual outlines as authored. Give learners labeled targets and stable chips, with drag, select-then-place, and removal controls. Keep chip placements scoped to the exercise and persist them by chip and zone ID.
- [ ] Check each zone against the exact set of expected normalized labels, including duplicate counts. Missing or extra chips fail; stale placements and empty draft answers do not count. Show per-zone feedback without obscuring the image.
- [ ] Provide standalone authoring and learner stories and a **Drag & Drop Bild** worksheet option. Cover responsive alignment, a zone with several answers, and placement without dragging. Use a deterministic local image fixture.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
