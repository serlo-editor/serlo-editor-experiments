# Lehrplaneditor · Mathematik 7

```sh
bun run --cwd src/2026-12-18-curriculum-editor-demo dev
```

Open <http://localhost:3000>. Open the same URL in another tab to try live
collaboration, including shared rich text and presence. Tabs on the same origin
share a Yjs document through `BroadcastChannel`; there is no remote server or
persistence. Export JSON before closing the last tab if you need to keep a copy.
The static `build` command produces the same demo in `dist/`.

The official outline and lesson counts come from `SPEC.md`, which cites
[LehrplanPLUS][source]. Competency wording, metadata assignments, cross-references
and resources are reconstructed sample data, not official LehrplanPLUS content.

The demo uses the experiment's existing editor, schema, rich-text and Yjs store.
Each area or competency has one stable record and an independently changeable
placement, so moving a node does not replace its text or metadata. The JSON view
exports nested learning areas and arrays of reference IDs, not the Yjs storage
layout. If concurrent moves create a cycle, each tab projects the same node to
the top level to keep all areas visible. Concurrent additions beneath a deleted
parent are also kept: areas appear at the top level and competencies in the
fundamental section.

Run `bun run --silent fix` in this directory for lint, formatting, types, and unit
tests. For browser tests, run `bun run test:e2e` with `BUN_CHROME_PATH` pointing to
Chrome's headless shell as described in the repository guide.

[source]: https://www.lehrplanplus.bayern.de/fachlehrplan/gymnasium/7/mathematik
