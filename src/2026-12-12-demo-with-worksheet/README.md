# Exercise demo with worksheets

Collaborative exercise editor and learner preview. Each exercise type has its own
room; the **Arbeitsblatt** tab hosts one worksheet composed of text and any of
the eight existing exercise types.

## Run and check

```sh
bun dev
bun run fix
bun run build
```

## Structure

- `src/editor/storage/`: backend-neutral cells, arrays, maps, transactions,
  revisions, and subscriptions. `FlatNodeStore` supports local use and tests;
  `YjsNodeStore` owns collaborative content on one document with shared awareness.
- `src/editor/schema/`: typed handles, snapshots, units, and rich text.
- `src/editor/rich-text/`: rich-text definitions compiled to ProseKit extensions.
  Tasks support bold, italic, links, headings, lists, code blocks, formulas
  (TeX via Temml), spoilers, boxes, images, YouTube videos, GeoGebra applets,
  and tables. Spoilers, boxes, and media are plain ProseMirror nodes; DOM node
  views add the spoiler toggle, the box type picker, and link cards for media.
  `renderStaticRichText` turns them into `<details>`, badges with icons, and
  typeset formulas for the learner preview.
- `src/editor/content/`: unit definitions with local authoring renderers for
  text, single/multiple choice, text input, fill-in-the-blank (typed and drag &
  drop), image drag & drop, free text, interactive video, and worksheet. Video marks hold a
  `childUnit` of the exercises, rendered by `UnitView` in the editor; in the preview
  nested exercises report their result through `CheckStatusListener` in `CheckBar`. Root is an array of explicit
  child-unit variants. Worksheet is a dedicated unit with an ordered list of
  non-worksheet child units. Position changes preserve child and rich-text
  identity; insertions, duplication, and deletion are collaborative. Unit IDs key
  content; rich-text IDs key answer rows and scope remote cursors. Answers are inline rich text compared as plain text.
- `src/editor/session.ts`: document/awareness lifetime, document binding, export.
- `src/editor/components/`: authoring UI and local toolbar/focus state.
- `src/demo/`: exercise types and a sample solar-system worksheet with their
  initial snapshots, one collaborative session per tab, and an interactive
  learner preview (`src/demo/preview/`). Standalone exercises check individually;
  worksheet exercises use a single check button at the bottom.

Sessions join their room before binding the root; the first peer seeds an empty
room. Transport uses an explicit origin to avoid echo without losing null-origin
edits; awareness remains editor-scoped. Without `PUBLIC_SYNC_HOST`, tabs sync
locally via BroadcastChannel. With a configured host, the Cloudflare Worker
stores room documents.
React subscribes to store-local revisions. Focus/selection and learner answers
never enter structural content or a replicated update counter.

Preview reads typed handles and serializes rich-text JSON with its ProseMirror
schema. It never mounts another editor view. Learner answers stay local to the
preview and are not persisted. Worksheet checking reviews all visible exercises
at once; "Antworten bearbeiten" preserves learner input. Inside a worksheet,
interactive-video mark exercises stay inline so the video cannot block playback
waiting for a per-exercise check. Editor and learner panes scroll together using matching
unit IDs (including worksheet items), with proportional fallback between anchors. Reset
remounts preview without clearing authored content. Collaboration remains mounted while hidden.

## Lifetime and limits

App creates sessions in an effect, including under StrictMode. Rich-text components
register local callbacks and mount/unmount views; session destruction disconnects
transport, unmounts cached editors, and destroys awareness/documents. Editors and
revision tracking follow session/document lifetime; no automatic fragment garbage
collection or backend disposal API is added.

Transactions do not roll back. Collaborative rich-text writes require mounted
views. Imports validate the whole content tree before creating shared documents,
but this does not turn arbitrary backend transactions into atomic imports.
Document-wide React subscriptions are deliberate; granular subscriptions can be
added if rendering cost warrants them.

No persistence, network provider, legacy Yjs-layout migration, generic node index,
external JSON import/export, new debug panels, or global undo redesign.
