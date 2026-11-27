# Architecture Exploration: Current schema and store

**Status:** Recommendation only. No direction chosen; no migration started. Scope: `src/current/src/schema/`, `src/current/src/store/`, and direct worksheet/rich-text consumers. Decision horizon: next year **assumed**, not confirmed. Evidence: source, specs, callers, and prior learnings; no production usage or performance data supplied.

## Goal

Keep schema-authored, typed snapshots and live handles over interchangeable flat, immutable, and Yjs storage. Make implementation simpler without losing rich-text editing or collaboration.

## Problem

One `DocumentStore` interface combines graph reads, writes, root lifecycle, notifications, and rich-text editors. `record.getOrCreate()` knows `ReadonlyNodeStore` and constructs a temporary store for a missing readonly entry. Backend-specific ref types complicate generic schema types; shared specs use `NodeStore<any>`, so passing runtime tests does not prove type portability. Need decide whether to clean these boundaries, change storage representation, or do less.

## Invariants

- Schemas own defaults, typed snapshots/handles, and composition. Ordinary new schema kinds should not force edits to every backend.
- Flat and Yjs retain independently editable child identity. Yjs keeps concurrent map/array edits and character-level collaborative rich text. Exported snapshots stay nested JSON, not refs or editor IDs.
- Readonly worksheet documents reject writes, including rich-text edits. Missing answers/feedback may display defaults **without storing them**; editable modes create missing entries when accessed.
- Content, answers, and feedback remain separate documents; current worksheet has at most one writable document per mode. Exercise/block IDs survive snapshots to associate documents.
- Existing roots reopen without overwriting data. Revisions/subscriptions report readable local and remote changes, not unrelated Yjs namespaces. Store disposal releases store-owned editors/listeners, not caller-owned `Y.Doc` or awareness.
- Rich-text import respects configured ProseKit schema/extensions; invalid content must not attach corrupt data.

## Non-Goals

No implementation, migration sequence, budget, persistence or authorization design, new schema grammar, fine-grained React subscriptions, or ProseKit/Yjs replacement. Separate worksheet documents are already an accepted decision (`learnings/2026-10-25-how-to-implement-multimode.md`).

## Constraints

- Bun, TypeScript, React, ProseKit, and Yjs are installed (`src/current/package.json`). Flat refs are ID-table keys, readonly refs are frozen nested JSON, and Yjs refs are shared `Y.Map`/`Y.Array` types. A common JSON object cannot replace them without proving identity and merge behavior.
- No measured latency, memory budget, external consumer inventory, or team capacity supplied. Existing Yjs documents may constrain format changes; confirm before deciding.
- History matters: `learnings/2026-09-19-flat-storage-is-not-general-json-storage.md` rejects flat-value storage as common Yjs kernel. `learnings/2026-09-26-storage-fixed-schema-extensible.md` argues for fixed graph primitives and open schema kinds. Recent `971aa99` corrected nested-ref handling in readonly storage. These are intent and past fixes, not proof of future fit.

## External Surfaces

- `@editor/schema` exports schema builders, `openRoot`, `SnapshotOf`, and `StoredValueOf` (`schema/index.ts`). Bound handle methods and nested JSON `snapshot()` are observable contracts.
- `@editor/store` exports flat, readonly, and Yjs stores plus `NodeStore` (`store/index.ts`). Schemas/worksheet depend on `root.getOrCreate`, transactional writers, revision/subscription, disposal, and `editor.create/get`.
- `openWorksheet`/`useWorksheetSession` select one writable document by mode, recreate documents from snapshots on mode changes, and subscribe to the active store (`worksheet/worksheet.ts`). No repository save/load or CLI entrypoint appears in `src/current/src/`.
- Yjs `Y.Doc` updates, namespaced roots/fragments (`storeName`), awareness, and ProseKit extensions are integration contracts (`store/yjs.ts`, `store/editor-awareness.ts`, `rich-text/editor.ts`). Shared `Y.Doc` means shared sync/access policy: namespacing is **not** authorization.
- Rich-text cells store `{ kind: "richText", editorId }`; snapshots export ProseMirror JSON (`schema/rich-text.ts`). Flat, readonly, and Yjs editors have different lifecycle and notification behavior.

## Current System

- **Schema composition** — `schema/{types,primitives,array,object,record,tagged-object,discriminated-union,block}.ts` owns defaults, graph creation, bound handles, and snapshots. Inputs: child schemas, snapshots, refs. Dependencies: `NodeStore<Refs>` and React for blocks/exercises. Pain: repeated `create`/`bind`, multiple object/tagged/block views, casts, assumed ref compatibility.
- **Root and dynamic records** — `schema/{open-root,record}.ts` owns lazy root initialization and keyed children. Inputs: initial snapshot or key. Outputs: handles. Pain: `record` imports concrete readonly backend; missing readonly child lives in separate temporary store. Some child creation happens before enclosing insert transaction.
- **Graph contract** — `store/{types,writer,change-tracker}.ts` owns `cell/array/map`, scoped writers, revisions, and notifications. Inputs: JSON values, refs, writes. Pain: one interface exposes writable methods that immutable storage must reject; generic transaction signatures strain backend types.
- **Flat graph** — `store/flat.ts` owns ID tables and local notifications. Dependencies: ProseKit plugin for rich text. Pain: IDs allocated globally; replacement can leave unreachable nodes; rich-text notifications coalesce on a microtask rather than synchronously.
- **Readonly graph** — `store/readonly.ts` owns frozen JSON refs and readonly ProseKit editor. Pain: writes are represented by throwing methods; readonly editor protection patches several editor/view APIs.
- **Yjs graph** — `store/{yjs,editor-awareness}.ts` owns namespaced shared types, remote notifications, editors, and per-editor presence. Inputs: external `Y.Doc`, awareness, namespace. Pain: refresh/teardown special cases and namespace scans; external doc ownership complicates lifecycle.
- **Worksheet orchestration** — `worksheet/{worksheet,context}.ts`, `schema/exercise.tsx` own mode selection, three document views, and render props. Pain: default-display policy crosses worksheet, record, and exercise; mode switch reopens from snapshots instead of retaining store identity.

**Primary flow:** worksheet chooses stores -> `openRoot` creates or reopens root -> schemas recursively create graph and bind handles -> handles read/write primitives -> store updates revision -> React rerenders -> `snapshot()` exports nested JSON. Rich text goes through cell metadata, store editor factory, then ProseKit; Yjs binds a named fragment.

**Evidence:** `store/{types,rich-text,yjs,readonly}.spec.ts` and `schema/{record,rich-text,exercise}.spec.tsx` cover backend behavior, including two-peer Yjs edits. `test-utils/test-with-stores.ts` erases ref specificity with `NodeStore<any>`; it cannot establish compile-time portability. No production incidents or benchmarks observed.

**Hotspots:** readonly record fallback; creation before insertion transaction (`schema/array.ts`); readonly ProseKit interception; Yjs root/fragment namespace; multiple object/tagged/block binds; expired-writer semantics; test type erasure.

## Option 1: Keep graph kernel; move mode policy out of schemas (evolutionary)

### Architecture Shape

Keep `cell/array/map`, schema-owned `create/bind`, and all three backend representations. Distinguish **reading an existing record child** from **ensuring one exists in a writable document**. Worksheet/exercise decides when missing data should be an isolated readonly default. Group structural child creation and attachment coherently in the writable store's transaction; retain current no-rollback semantics on errors. Keep per-backend rich-text editor integration behind store boundary.

Illustrative API, **pseudocode, not proposed implementation**:

```ts
const answer =
  answers.find(exerciseId) ??
  (canEditAnswers
    ? answers.ensure(exerciseId, () => answerSchema.defaultValue())
    : readonlyDefault(answerSchema, answerSchema.defaultValue()))

// readonlyDefault is detached: answers.snapshot() remains unchanged.
// Both editable backends still use the same answer schema.
```

`find` reads without side effects; `ensure` persists once only when writes are allowed. No `instanceof ReadonlyNodeStore` belongs in `record`.

**Ownership/data flow:** schema handle -> generic graph; worksheet/exercise -> persistence/default choice; backend -> refs, revisions, editor lifecycle. Existing flat/readonly/Yjs and JSON export remain. Simpler policy and fewer unattached structural allocations; harder: read/ensure API compatibility and remaining monolithic store/editor contract.

### Why It Might Work

Current shared tests already exercise schema semantics over flat/Yjs, concurrent record updates, rich text, and immutable snapshots. Preserve their proven graph granularity while removing observed concrete-backend leakage.

### Tradeoffs

Low new concept count and moderate caller API work. Store typing/editor coupling remain. Same Yjs shape makes rollback and cleanup substantially easier than a representation rewrite.

### Failure Modes (one-year pre-mortem)

- New backend needs no rich-text capability but must implement stubs. **Signal:** throwing or unused store methods. **Prevention:** revisit Option 3 when a concrete backend requires it.
- Detached default looks editable or outlives owner. **Signal:** UI changes readonly answer or stale editor survives disposal. **Prevention:** explicit readonly ownership contract and exercise/rich-text tests.
- Transaction placement breaks Yjs child integration or revision timing. **Signal:** remote insert not readable, extra revisions, unexpected partial save. **Prevention:** two-peer proof; preserve documented no-rollback behavior.

### Disqualifiers

Wrong if real consumers need strongly typed per-capability stores or immutable rendering must avoid ProseKit entirely.

### Cleanup / Migration Implications

Likely remove `instanceof ReadonlyNodeStore` and temporary-store fallback from `schema/record.ts`; put choice at worksheet/exercise boundary. Avoid speculative object/tagged/block changes. No Yjs format change expected.

### Unknowns

- **Architectural:** who owns detached default and is `getOrCreate` consumed outside worksheet?
- **Runtime:** concurrent root initialization, orphaned refs, exception timing.
- **Organizational:** is readonly presentation safety or security; are there external callers?

## Option 2: Store nested JSON trees; address children by path or identity (simplifying representation)

### Architecture Shape

Use snapshot tree as structural model: flat holds owned nested JSON, readonly holds frozen JSON, Yjs maps objects/arrays to integrated `Y.Map`/`Y.Array`. Schema handles resolve children through the tree. Rich text keeps a separate editor/fragment capability. This removes flat reference tables and much graph `create` plumbing, **but** cannot use array indices as long-lived identity.

Illustrative access pattern, **pseudocode**:

```ts
const item = document.array("items").childByIdentity(itemId)
item.field("question").set("Revised")

// Concurrent inserts before item must not change what `item` points to.
// Yjs maps child nodes to native shared types; it cannot replace the whole JSON tree on edit.
```

`childByIdentity` is deliberately unspecified: introducing a reliable token for every child (including strings) is the main unsolved design cost, not a helper already present.

**Ownership/data flow:** nested snapshots -> backend tree -> schema path/identity handles -> backend writes -> snapshots. Flat and readonly may shrink. Yjs needs a new path/identity mapping; fragment association and concurrent edits become harder.

### Why It Might Work

The tree matches exported JSON and simplifies snapshot-oriented, single-user use. Plausible if Yjs compatibility and stable live handles can be proved or deliberately relaxed.

### Tradeoffs

Simple only for snapshot reads. Identity tokens, Yjs merge rules, and editor fragments raise total concept count. Migration, cleanup, and rollback are hardest because existing Yjs document layout may change.

### Failure Modes (one-year pre-mortem)

- Handle addresses wrong child after insert or remote merge. **Signal:** editing sibling after reorder. **Prevention:** prove stable identity before choosing; never retain index-only handles.
- Yjs writes replace subtrees, losing independent edits. **Signal:** concurrent map additions or character edits disappear. **Prevention:** require native-type, two-peer convergence proof.
- Rich-text fragment and tree node disagree. **Signal:** stale snapshot/editor or orphan fragment. **Prevention:** prove deterministic identity and import/export pairing.

### Disqualifiers

Wrong if current Yjs merge behavior, stable child handles, or persisted document shape is mandatory without a credible mapping. A smaller flat adapter alone does not justify a much larger Yjs adapter.

### Cleanup / Migration Implications

Would replace much of `store/{flat,yjs,readonly,types}.ts`, schema creation/binding, and graph specs. Old Yjs data may need compatibility; dual graph/path adapters could linger.

### Unknowns

- **Architectural:** identity after moves/replacements, extensible schemas over tree paths.
- **Runtime:** Yjs merge behavior/performance and editor fragment lifetime.
- **Organizational:** stored Yjs format compatibility and whether collaboration guarantees may change.

## Option 3: Split graph reads, writes, and rich-text capabilities (structural)

### Architecture Shape

Keep graph representation, but offer separate graph-read/root-view, transactional graph-write, and rich-text editor capabilities. Readonly documents expose no graph writer; writable sessions do. Schema handles bind to needed capabilities; worksheet chooses binding intent. A graph backend need not pretend every store supports mutation or editor creation.

Illustrative composition, **pseudocode**:

```ts
const readonly = bind(schema, { graph: readonlyGraph, richText: readonlyEditors })
const editable = bind(schema, { graph: yjsGraph, write: yjsWriter, richText: yjsEditors })

readonly.snapshot() // No graph writer on this document.
editable.title.set("Revised")
// Still enforce readonly ProseKit behavior at runtime.
```

Typing bound handles correctly may require separate read/write handle types; this example intentionally leaves that unresolved. ProseKit's imperative editor also needs runtime protection, regardless of TypeScript capabilities.

**Ownership/data flow:** session selects capabilities -> schema binds handle -> graph backend supplies primitives -> optional editor service handles rich text. Yjs graph and snapshot format remain. Easier to tell who may write; harder to infer and maintain generic handle types and lifecycle across ports.

### Why It Might Work

Directly addresses `ReadonlyNodeStore.transact()` throwing and `DocumentStore` combining unrelated responsibilities. Worth considering if headless readonly views, compile-time write restrictions, or a backend without rich text becomes a real requirement.

### Tradeoffs

Stronger boundary clarity at cost of more interfaces, generic types, and possible adapters. API/type migration is broad; data format stays stable, so rollback is easier than Option 2, harder than Option 1.

### Failure Modes (one-year pre-mortem)

- Capability types proliferate. **Signal:** each schema adds casts or mode conditionals. **Prevention:** prove inference on primitive, record, and rich text before committing.
- Type-level readonly fails at ProseKit boundary. **Signal:** content changes through editor API. **Prevention:** retain runtime readonly editor checks.
- Sessions duplicate editor/awareness ownership. **Signal:** leaks or double disposal. **Prevention:** assign one lifecycle owner; keep external `Y.Doc` caller-owned.

### Disqualifiers

Wrong if no actual backend or consumer benefits from per-capability APIs; replacing one store interface with many pass-through adapters adds complexity.

### Cleanup / Migration Implications

Could retire monolithic `DocumentStore`, throwing readonly transaction methods, and `record` backend test. Temporary compatibility facades may be hard to remove. Yjs document shape can remain unchanged.

### Unknowns

- **Architectural:** can read/write handles infer types without `any` or unsafe assertions?
- **Runtime:** readonly editor bypasses and editor lifetime across mode changes.
- **Organizational:** demand for headless rendering or additional backend types.

## Option 4: Fix only the readonly record fallback (do less)

### Architecture Shape

Keep current interfaces, transactions, editors, and graph. Supply a non-creating record lookup and let worksheet/exercise display a readonly default when absent. Leave all other store concerns untouched until a concrete need appears.

Illustrative call, **pseudocode**:

```ts
const answer =
  answers.getExisting(exerciseId) ?? readonlyDefault(answerSchema, answerSchema.defaultValue())

// Writable answering path keeps today's getOrCreate behavior.
```

Only the known schema-to-concrete-backend dependency disappears. Unlike Option 1, this does not redefine structural creation transactions or generally separate record reads from writes.

**Ownership/data flow:** unchanged except default-display decision moves to the caller. Simpler local schema; harder if many non-worksheet callers later duplicate the rule.

### Why It Might Work

Existing complexity protects observed collaboration, immutability, and notification behavior. No measured bottleneck or confirmed demand for stronger types warrants redesign yet.

### Tradeoffs

Lowest concept count, migration burden, cleanup burden, and rollback cost. Operability, testability, backend extensibility, and existing monolithic API remain as they are.

### Failure Modes (one-year pre-mortem)

- More schema modules add backend/mode checks. **Signal:** another `instanceof` or implicit default rule. **Prevention:** reconsider Option 1.
- Detached allocations or partial failures become visible. **Signal:** graph growth or unreadable roots. **Prevention:** measure and address transaction semantics when evidence appears.
- Readonly ProseKit becomes too heavy. **Signal:** bundle or latency misses targets. **Prevention:** measure before adding view capabilities.

### Disqualifiers

Wrong if the actual goal is simpler backend authoring, compile-time readonly handles, or addressing creation/transaction risk now.

### Cleanup / Migration Implications

Remove concrete-backend branch in `schema/record.ts` only; leave unrelated TODOs. No format change and easy rollback.

### Unknowns

- **Architectural:** other consumers of missing-record defaults.
- **Runtime:** unreachable nodes and readonly editor cost at real scale.
- **Organizational:** timeline for new backends and external consumers.

## Tradeoff Comparison

Ratings are relative, not numerical measurements. Each line compares the same concern across all four options.

- **Concept count:** 4 lowest; 1 low (existing graph plus explicit default policy); 2 low for snapshots but high once child identity/Yjs are included; 3 highest with capability ports and mode-aware handle types.
- **Boundary clarity:** 1 cleanly separates schema from worksheet policy; 3 can make read/write/editor ownership explicit if ports stay small; 4 removes one leak; 2 may blur schema paths and storage identity.
- **Migration difficulty:** 4 low; 1 moderate API/transaction work; 3 broad API/types; 2 highest, with potential Yjs format mapping.
- **Cleanup burden:** 4 lowest; 1 limited code/docs; 3 risks lingering compatibility facades; 2 risks graph/path adapters and dual-format docs.
- **Rollback:** 4 and 1 easy, because graph data shape stays; 3 moderate API rollback; 2 hard if synchronized document format changes.
- **Operability:** 1 retains existing scoped Yjs diagnostics; 4 unchanged; 3 may clarify lifecycle but adds owners; 2 adds path/fragment debugging with unproven behavior.
- **Testability:** 4 reuses existing specs; 1 also needs default-policy/transaction proofs; 3 needs type and editor runtime matrix; 2 needs new two-peer identity/convergence tests.
- **Extensibility:** 1 and 4 keep open schema kinds over fixed graph; 3 could better support genuinely different store capabilities; 2 depends on reliable tree identity and rich-text mapping.
- **Lock-in:** 1/4 retain existing graph/Yjs shape; 3 commits to session/port APIs; 2 commits to path identity and possibly a new document format.

## Must-Be-True Assumptions

For each option: why assumption matters; how to check; fastest disproof.

- **1 — Missing readonly defaults belong to worksheet policy, not all records.** Otherwise moving fallback out of `record` breaks other consumers. Check callers and standalone record expectations. Disproof: a non-worksheet consumer needs the same implicit fallback.
- **1 — Existing graph fits foreseeable storage needs.** Otherwise narrow cleanup defers a necessary redesign. Map next actual backend/feature to `cell/array/map` plus rich text. Disproof: required native capability cannot reasonably lower into these primitives.
- **2 — Child identity survives array-index shifts.** Otherwise retained handles edit wrong child. Prove insert/move on two peers while holding a child handle. Disproof: handle resolves to sibling after insert.
- **2 — Native Yjs tree mapping retains merge and fragment behavior.** Otherwise collaboration regresses. Prove concurrent map, array, and rich-text edits. Disproof: lost update or mismatched snapshot after convergence.
- **3 — Ports improve type clarity overall.** Otherwise structural split adds wrappers. Type-check primitive, record, and rich text on all backends without erased refs. Disproof: more generics, assertions, or mode branches than current contract.
- **3 — Readonly presentation can enforce rich-text immutability at runtime.** Types cannot constrain every ProseKit method. Mount editor and attempt known write paths. Disproof: readonly content changes.
- **4 — Leak is isolated and expansion is not imminent.** Otherwise local fix repeats. Inventory planned consumers/backends. Disproof: next schema immediately needs another backend-specific check.

## Risk Register

- **Yjs convergence/root reopen regression (1, 2, 3).** Higher risk for 2 because representation changes; high impact. Reuse two-peer tests and prove identity/format before any commitment.
- **Readonly default persists or becomes editable (all).** Plausible, high impact. Keep read/ensure distinct and verify answer snapshot stays empty during feedback/viewing; test rich text.
- **Orphaned refs or editors on replacement/failure (all).** Frequency unmeasured; potentially material. Inspect ownership, test disposal/error paths, measure before claiming garbage collection is needed.
- **API/type regressions hidden by `NodeStore<any>` (1, 2, 3).** Likely without type-level checks. Require compile-time proofs with concrete backend refs.
- **Yjs namespace mistaken for permission (all).** High impact if reused in production. Access control belongs outside shared `Y.Doc`.
- **Snapshot mode switching breaks live collaboration continuity (all).** Need product decision; current worksheet recreates documents. Do not promise a persistent live session without proof.

## Validation Spikes

**Proposals only. None run.** Each is narrow and evidence-producing; no spike commits to a migration.

- **Record/default behavior (small, one workflow).** Question: can read/ensure keep schema backend-neutral? Success: answer snapshot stays `{}` in feedback/viewing, answering creates once, readonly editor cannot write. Failure: default persists or becomes editable.
- **Type-only contract comparison (small, compile-only).** Question: can flat, readonly, and Yjs satisfy Option 1 or 3 without `NodeStore<any>`? Success: primitive, record, rich-text usage infer concrete refs. Failure: port explosion or erased guarantees.
- **Two-peer tree identity/convergence (medium, mandatory before Option 2).** Question: do path handles survive insertion and independent Yjs edits? Success: same child remains addressable and map/array/text edits converge. Failure: wrong child or lost update.
- **Creation/failure trace (small).** Question: are child creation, root initialization, and Yjs attachment safe enough for Option 1? Success: remotely readable child, no observable broken root, documented no-rollback errors. Failure: dangling root or missing integrated child.
- **Readonly editor footprint (small measurement).** Question: is ProseKit-based readonly display an actual cost? Success: acceptable bundle/latency/disposal for target. Failure: material cost warrants a distinct view capability.

## Recommendation

**Option 1, provisionally.** It keeps tested graph composition, distinct backend refs, nested JSON snapshots, Yjs merges, and rich-text collaboration. It removes the observed policy leak and clarifies structural creation without inventing path identity or a capability framework. Easier to reverse than Options 2/3; tackles more than Option 4. Recommendation does **not** authorize code changes.

## Runner-Up

**Option 4** if only readonly fallback needs fixing and no new backend or stronger write contract is planned. It loses if ambiguous creation transactions and wide store API are already causing real costs. If evidence shows they are not, prefer Option 4.

## Why The Other Options Lose

- **Option 2:** Nested JSON simplifies flat/readonly snapshots but makes Yjs child identity, concurrent edits, and rich-text fragments harder. A full representation rewrite has not earned its cost.
- **Option 3:** Cleaner type boundaries in principle, but no confirmed consumer requires port types throughout schemas/worksheet. Choose it if compile-time readonly, headless views, or a new backend becomes concrete and a type spike proves the payoff.

## Decision Needed

Confirm horizon, public API/Yjs document compatibility, readonly meaning (presentation vs security), and next backend/headless-view plans. Choose Option 1 or narrower Option 4 after those answers. Option 3 requires type proof; Option 2 requires identity/convergence proof. No spikes run or migration started.

## Handoff to audit-and-migrate

**Pending user choice.** If Option 1 is selected, pass along:

- **Chosen architecture/rationale:** Pending confirmation; provisional fixed graph with worksheet-owned missing-value policy. Preserve CRDT-native graph and nested JSON snapshots.
- **Invariants/non-goals:** Sections above; especially readonly behavior, Yjs convergence, ProseKit rich text, separate documents. No authorization/persistence redesign.
- **Critical workflows:** root reopen; schema bind/snapshot; editable ensure vs readonly default; array insertion; rich-text edit/display; mode switch; Yjs sync and editor disposal.
- **External surfaces:** `@editor/schema`, `@editor/store`, worksheet sessions and JSON snapshots, `Y.Doc`/awareness/`storeName`, ProseKit extensions and ProseMirror JSON. No observed CLI/env/jobs; confirm other consumers.
- **Known hotspots:** `schema/{record,open-root,array,object,tagged-object,block,rich-text}.ts`, `store/{types,readonly,yjs,flat,writer,editor-awareness}.ts`, `worksheet/worksheet.ts`, `schema/exercise.tsx`, shared specs.
- **Leading risks:** readonly fallback ownership, expired writer/partial failure, Yjs child integration and root concurrency, rich-text disposal, shared-test type erasure.
- **Expected deletion zones, not a plan:** `record`'s backend `instanceof`/temporary readonly store; any binding duplication proved redundant; stale docs on `getOrCreate`. No known scripts/config/env/adapters slated for deletion. Other options require their own handoff after selection.
- **Validation spikes already run:** None. **Still needs proof:** readonly default semantics, typed concrete-store compatibility, Yjs creation/attachment, external consumer expectations.
