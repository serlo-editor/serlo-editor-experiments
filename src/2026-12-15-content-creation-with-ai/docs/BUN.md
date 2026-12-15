# Bun reference

Use Bun APIs in tooling, tests and server adapters. Keep browser-facing editor code portable. Check `bun --version` before relying on newer APIs. For topics not listed here, use the [Bun documentation index](https://bun.com/llm.txt).

## Runtime and packages

- [Runtime](https://bun.com/docs/runtime/index.md) · [TypeScript](https://bun.com/docs/typescript.md) · [TS 6/7](https://bun.com/docs/typescript-6.md) — `bun run`, `--cwd`, TS/TSX execution and explicit `types`. Running TypeScript does not type-check it; retain `tsc --noEmit`.
- [Module resolution](https://bun.com/docs/runtime/module-resolution.md) · [JSX](https://bun.com/docs/runtime/jsx.md) · [Node compatibility](https://bun.com/docs/runtime/nodejs-compat.md) — `@editor/*` path aliases, `import.meta.dir`, React transforms and `node:` imports.
- [Workspaces](https://bun.com/docs/pm/workspaces.md) · [Filters](https://bun.com/docs/pm/filter.md) · [Install](https://bun.com/docs/pm/cli/install.md) · [Lockfile](https://bun.com/docs/pm/lockfile.md) — `src/*` and `templates/*`, targeted scripts, `bun.lock` and `--frozen-lockfile`.

## Component gallery

The [gallery README](https://github.com/serlo-editor/serlo-editor-experiments/blob/main/src/2026-11-27-gallery-with-bun/README.md) reports two limitations in Bun 1.4.4. Verify each workaround on the target Bun version before removing it. Paths below are relative to the gallery.

- **Story discovery:** keep the virtual registry until `import.meta.glob()` discovers the expected `*.stories.tsx` files. See `src/story-registry.ts`, [Glob](https://bun.com/docs/runtime/glob.md) and [build plugins](https://bun.com/docs/bundler/plugins.md).
- **Browser build and reload:** keep the custom pipeline until HTML dev-server mode provides the expected CSS Module exports and reload behavior. See `src/build.ts`, `src/dev-server.ts` and `src/assets.d.ts`.
- **Build output:** check GitHub Pages asset paths when changing [HTML entrypoints](https://bun.com/docs/bundler/html-static.md), [Bun.build](https://bun.com/docs/bundler/index.md), [CSS](https://bun.com/docs/bundler/css.md) or [loaders](https://bun.com/docs/bundler/loaders.md).
- **Server:** [Bun.serve](https://bun.com/docs/runtime/http/server.md). For native reload options, compare the [fullstack dev server](https://bun.com/docs/bundler/fullstack.md), [hot reloading](https://bun.com/docs/bundler/hot-reloading.md) and [watch mode](https://bun.com/docs/runtime/watch-mode.md).

## Testing and tooling

- **Unit tests:** [Runner](https://bun.com/docs/test/index.md) · [Writing tests](https://bun.com/docs/test/writing-tests.md) · [Discovery](https://bun.com/docs/test/discovery.md). Use `.spec.ts(x)` or `.test.ts(x)` for default discovery, not for gallery E2E.
- **DOM tests:** [Lifecycle](https://bun.com/docs/test/lifecycle.md) · [Happy DOM](https://bun.com/docs/test/dom.md) · [Configuration](https://bun.com/docs/test/configuration.md) · [Isolation](https://bun.com/docs/test/parallel.md). The editor installs and restores DOM globals locally.
- **Browser tests:** follow [Gallery E2E tests](E2E_TESTS.md) for story IDs, Chrome setup and server ownership. For harness changes, see [WebView](https://bun.com/docs/runtime/webview.md), [child processes](https://bun.com/docs/runtime/child-process.md) and [utilities](https://bun.com/docs/runtime/utils.md).
- **Scripts:** [File I/O](https://bun.com/docs/runtime/file-io.md) · [Shell](https://bun.com/docs/runtime/shell.md) · [Color](https://bun.com/docs/runtime/color.md). Examples include `src/current/scripts/file-stats.ts` and gallery E2E tooling.

## Optional references

- [Standalone HTML](https://bun.com/docs/bundler/standalone-html.md) for offline demos; [Markdown](https://bun.com/docs/runtime/markdown.md) for import/export. Sanitize untrusted rendered HTML before insertion.
- [WebSockets](https://bun.com/docs/runtime/http/websockets.md) and [binary data](https://bun.com/docs/runtime/binary-data.md) provide transport, not Yjs protocol handling or persistence.
- [Transpiler](https://bun.com/docs/runtime/transpiler.md) scans dependencies; import scans alone cannot prove an export is unused.
- [Mocks](https://bun.com/docs/test/mocks.md) · [Snapshots](https://bun.com/docs/test/snapshots.md) · [Coverage](https://bun.com/docs/test/code-coverage.md) · [GitHub Actions](https://bun.com/docs/guides/runtime/cicd.md) · [Publishing](https://bun.com/docs/pm/cli/publish.md)
