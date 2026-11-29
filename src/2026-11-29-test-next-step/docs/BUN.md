# Bun reference

Selected documentation for Serlo Editor development and the Bun component gallery. Start with the [official Markdown index](https://bun.com/llm.txt); links below point to individual documentation pages. Check API availability against `bun --version` before adopting newer features.

## Runtime, TypeScript and packages — in use

- [Runtime](https://bun.com/docs/runtime/index.md) — `bun run`, package scripts, `--cwd`, direct TS/TSX execution.
- [TypeScript](https://bun.com/docs/typescript.md) · [TS 6/7](https://bun.com/docs/typescript-6.md) — Bun types, compiler configuration and explicit `types`; retain `tsc --noEmit` for type checking.
- [Module resolution](https://bun.com/docs/runtime/module-resolution.md) · [JSX](https://bun.com/docs/runtime/jsx.md) — ESM, `tsconfig.paths` (`@editor/*`), `import.meta.dir`/`dirname`, React JSX transforms.
- [Install](https://bun.com/docs/pm/cli/install.md) · [Lockfile](https://bun.com/docs/pm/lockfile.md) — dependency installation, `bun.lock`, `--frozen-lockfile`.
- [Workspaces](https://bun.com/docs/pm/workspaces.md) — repository-wide package management (`src/*`, `templates/*`).
- [Node.js compatibility](https://bun.com/docs/runtime/nodejs-compat.md) — support for existing `node:fs`, `node:path` and other Node APIs.

## Component gallery — in use

- [Bundler](https://bun.com/docs/bundler/index.md) · [HTML/static sites](https://bun.com/docs/bundler/html-static.md) — `Bun.build()`, HTML entrypoints, browser target, `outdir`, `minify`, build outputs and asset paths for GitHub Pages.
- [CSS](https://bun.com/docs/bundler/css.md) · [Loaders](https://bun.com/docs/bundler/loaders.md) — scoped `*.module.css` classes, asset imports and transpilation.
- [Build plugins](https://bun.com/docs/bundler/plugins.md) — `BunPlugin`, `setup`, `onResolve`, `onLoad`, namespaces and generated virtual modules.
- [Glob](https://bun.com/docs/runtime/glob.md) — `new Bun.Glob(pattern).scan(cwd)` for discovering `*.stories.tsx` files.
- [HTTP server](https://bun.com/docs/runtime/http/server.md) — `Bun.serve()`, request handlers, `Response`, `server.url`, `server.stop()`.

**Local implementation:** [gallery README](https://github.com/serlo-editor/serlo-editor-experiments/blob/main/src/2026-11-27-gallery-with-bun/README.md), `src/build.ts`, `src/dev-server.ts`, `src/story-registry.ts`, `src/assets.d.ts` (relative to gallery). README reports Bun 1.4.4 limitations with `import.meta.glob()` and CSS Module exports in HTML dev-server mode. Preserve virtual story registry and custom browser build/reload until verified unnecessary.

## Testing and tooling — in use

- [Test runner](https://bun.com/docs/test/index.md) · [Writing tests](https://bun.com/docs/test/writing-tests.md) — `bun:test`, `test`, `describe`, `expect`, async tests and assertions.
- [Test discovery](https://bun.com/docs/test/discovery.md) — `.spec.ts(x)`/`.test.ts(x)`, path and name filters, separating browser tests.
- [Lifecycle](https://bun.com/docs/test/lifecycle.md) · [DOM testing](https://bun.com/docs/test/dom.md) — setup/cleanup hooks, Happy DOM and React tests. Current editor installs/restores DOM globals locally.
- [WebView](https://bun.com/docs/runtime/webview.md) — real browser E2E: `Bun.WebView`, `navigate`, `evaluate`, `click`, Chrome backend and `BUN_CHROME_PATH`. Follow root `AGENTS.md` for workstation setup.
- [Spawn](https://bun.com/docs/runtime/child-process.md) · [Utils](https://bun.com/docs/runtime/utils.md) — `Bun.spawn()`, process cleanup, `Bun.sleep()` for gallery E2E.
- [File I/O](https://bun.com/docs/runtime/file-io.md) · [Shell](https://bun.com/docs/runtime/shell.md) · [Color](https://bun.com/docs/runtime/color.md) — `Bun.file().exists()`, `Bun.write()`, `$`, `.quiet()`, command output, `Bun.color()`; used in `src/current/scripts/file-stats.ts` or gallery E2E.

## Useful future capabilities

- [Fullstack dev server](https://bun.com/docs/bundler/fullstack.md) · [Hot reloading](https://bun.com/docs/bundler/hot-reloading.md) · [Watch mode](https://bun.com/docs/runtime/watch-mode.md) — evaluate replacing custom gallery reload with native HMR / React Fast Refresh.
- [Standalone HTML](https://bun.com/docs/bundler/standalone-html.md) — portable single-file editor demos and offline exports.
- [Test configuration](https://bun.com/docs/test/configuration.md) · [Parallel/isolation](https://bun.com/docs/test/parallel.md) — DOM preload, isolated globals and faster suites; do not parallelize fixed-port E2E without isolation.
- [Mocks](https://bun.com/docs/test/mocks.md) · [Snapshots](https://bun.com/docs/test/snapshots.md) · [Coverage](https://bun.com/docs/test/code-coverage.md) — controlled dependencies, selective output snapshots and untested behavior.
- [WebSockets](https://bun.com/docs/runtime/http/websockets.md) · [Binary data](https://bun.com/docs/runtime/binary-data.md) — possible Yjs collaboration transport; Yjs protocol and persistence remain application concerns.
- [Transpiler](https://bun.com/docs/runtime/transpiler.md) — `scan()` / `scanImports()` for dependency analysis and tooling (not proof of unused exports).
- [Markdown](https://bun.com/docs/runtime/markdown.md) — potential import/export tooling; sanitize untrusted rendered HTML before insertion.
- [Workspace filters](https://bun.com/docs/pm/filter.md) · [Publish](https://bun.com/docs/pm/cli/publish.md) · [GitHub Actions](https://bun.com/docs/guides/runtime/cicd.md) — targeted scripts, future editor package releases, CI installation.

Keep Bun-specific APIs in tooling, tests and server adapters; keep browser-facing editor code portable. Future capabilities are options, not implementation requirements.
