# Lehrplaneditor · Mathematik 7

```sh
bun run --cwd src/2026-12-18-curriculum-editor-demo dev
```

Open <http://localhost:3000>. The demo starts at **M7 4 – Kenngrößen von Daten**
without connecting to a sync server. Edits are temporary and isolated to the tab.
Use **Weitere Aktionen → Demo zurücksetzen** for a fresh demo, or download JSON there
to keep a copy.

### Optional collaboration

Open <http://localhost:3000/?collab=local> in each tab to share edits through
`BroadcastChannel`. Without `?collab`, even a configured sync server is ignored.
Reset is only available in the isolated demo, not in collaborative sessions.

To collaborate across browsers, set `PUBLIC_SYNC_HOST` to the host (without `https://`) of the
[November demo’s Cloudflare Worker](../2026-11-02-demo-version/server/README.md).
For local development, start the Worker, then run:

```sh
bun run --cwd src/2026-11-02-demo-version server:dev
# In a separate terminal:
PUBLIC_SYNC_HOST=localhost:8787 bun run --cwd src/2026-12-18-curriculum-editor-demo dev
```

Open <http://localhost:3000/?collab> to connect to the configured server.
The static `build` command also reads `PUBLIC_SYNC_HOST` and writes to `dist/`.
The GitHub Pages workflow already passes the repository variable of that name.
The curriculum uses its own room (`serlo:mathematik-7:v1`); the Worker saves the
shared document, but not presence. Anyone who can reach the Worker can edit the
room, so use it only for public demo data.

If the first sync fails or takes over eight seconds, the page opens a local
session instead. Those edits aren't sent to the server. If an already synced
connection drops, the page keeps the current document and tries to reconnect.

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
