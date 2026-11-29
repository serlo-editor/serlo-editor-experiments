# Editor API and rich-text gallery

```ts
import { RichTextBlock } from "@editor/blocks"
import { array } from "@editor/schema"
import { Editor, SerloEditor, WorksheetMode } from "@editor/worksheet"

const editor = new Editor({ schema: array(RichTextBlock) })
// <SerloEditor editor={editor} />
editor.setMode(WorksheetMode.Answering) // Read-only learner presentation
editor.dispose()
```

`Editor` initializes content from `schema.defaultValue()` and owns a `FlatDocumentStore` unless supplied a store. `initialContent` can override the default. Call `dispose()` when finished; supplied stores remain caller-owned. Existing worksheet APIs remain available for exercise schemas.

```bash
bun run dev       # gallery, port 3000
bun run build     # static gallery in dist/gallery/
bun run test:e2e  # browser tests, with BUN_CHROME_PATH set
```

Stories in `src/**/*.stories.tsx` export named React components. Put browser tests beside each story with the `.stories.e2e.ts` suffix. Bun needs an explicit path to run files without a `.test.ts` suffix. Authoring and learner rich-text stories use separate editor instances.
