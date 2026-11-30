# Editor API and rich-text gallery

```ts
import { RichTextBlock } from "@editor/blocks"
import { array } from "@editor/schema"
import { Editor, SerloEditor, EditorMode } from "@editor/editor"

const editor = new Editor({ schema: array(RichTextBlock) })
// <SerloEditor editor={editor} />
editor.setMode(EditorMode.Answering) // Read-only learner presentation
editor.dispose()
```

`Editor` initializes content from `schema.defaultValue()` and owns a `FlatDocumentStore` unless supplied a store. `initialContent` can override the default. For exercises, supply `answersSchema`, `feedbacksSchema`, and `initialSnapshot` together. Blocks access the current instance through `useEditor()`. Call `dispose()` when finished; supplied stores remain caller-owned.

```bash
bun run dev       # gallery, port 3000
bun run build     # static gallery in dist/gallery/
bun run test:e2e  # browser tests, with BUN_CHROME_PATH set
```

Stories in `src/**/*.stories.tsx` export named React components. Put browser tests beside each story with the `.stories.e2e.ts` suffix. Bun needs an explicit path to run files without a `.test.ts` suffix. Authoring and learner rich-text stories use separate editor instances.

## Contextual toolbar

`SerloEditor` renders one toolbar in every mode. Components under it can call `useToolbar()` to `activate(ownerId, items)` on selection and `clear(ownerId)` on deselection/unmount; only active owner's clear takes effect. Each item supplies a stable `id`, `side: "left" | "right"`, and any React `element`. Controls decide whether to render (return `null` if unavailable). Use `ToolbarButton` for icon actions. When contributing controls that need another provider (for example ProseKit), wrap each contributed element in that provider explicitly. See `src/editor/Toolbar.stories.tsx` for non-ProseMirror example.
