# Reimplementation findings

Source: `src/2026-11-15-demo-different-modes/`. Reimplemented four worksheet modes, text/gap/multiple-choice blocks, grading, feedback comments and overrides, JSON inspector, collaboration between two Yjs peers, and downstream resets on backward mode switches.

- Ported application blocks, authoring controls, and styles onto this experiment's existing schema, store, and worksheet APIs. Kept newer core implementations rather than replacing them with source versions.
- Adapted Yjs peers to `YjsDocumentStore` and `openWorksheet({ store })`; worksheet and store listeners/editors are released before destroying awareness and Yjs documents. Worksheet subscriptions drive both editor and JSON inspector updates.
- Locked feedback modes now read answers without creating them. Missing answers and viewing-only feedback use temporary flat stores; giving feedback writes grades only to feedback document. `StoredRecord.get()` supports reads without writes.
- Existing unit tests, browser E2E tests, and build pass. No new tests added.

Demo remains in-memory: no persistence or access control. JSON inspector exposes solutions. For real collaboration, provide transport, document-level permissions, and resource cleanup on disconnect.
