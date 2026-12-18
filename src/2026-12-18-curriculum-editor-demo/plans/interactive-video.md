# Add Interactive Video

Add `src/blocks/interactive-video/InteractiveVideo.tsx` with type `interactive-video`. Build on the other exercise tasks in this [backlog](README.md). References: demo [authoring and timeline](../../2026-11-02-demo-version/src/editor/content/interactive-video.tsx), [learner view](../../2026-11-02-demo-version/src/demo/preview/interactive-video.tsx), and [player](../../2026-11-02-demo-version/src/editor/video-player.tsx).

- [ ] Accept YouTube and browser-playable video sources. Let authors add, move, title, and remove timestamped markers, set automatic opening and required completion, and edit one nested exercise per marker. Use an explicit union of leaf exercises; no nested videos or worksheets. Keep playback and selection state out of authored content.
- [ ] Pause playback for auto-open markers, make other markers openable from the timeline, and render the ordinary exercise in an accessible bottom sheet. Show progress and prevent seeking or continuing past an unfinished required marker. A successful check or a valid Free Text submission completes the corresponding marker; typing alone or an incorrect check does not.
- [ ] Integrate checks and reviews with the existing activity rules. Use the child exercise ID for its answer, feedback, and attempts. Checking a marker must not check unrelated worksheet items, and duplicating a video must give its nested exercises fresh IDs. Resetting the live preview must not affect real responses.
- [ ] Provide standalone authoring and learner stories and an **Interaktives Video** worksheet option. Use a local video fixture or controlled player for tests; verify automatic opening, optional continuation, required-marker gating, and isolated progress across multiple videos.

Apply the [shared acceptance criteria](README.md#shared-acceptance-criteria).
