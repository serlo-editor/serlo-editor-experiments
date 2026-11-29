# Bun component gallery

Minimal fixture explorer for React components. No Storybook runtime or story registration.

```bash
bun run playground          # Bun-built dev server, live reload, port 3000
bun run playground:build    # static site in dist/ (relative asset URLs for GitHub Pages)
bun run test                # component tests
bun run test:e2e            # Bun.WebView browser test; requires Chrome
```

Add a `*.stories.tsx` file anywhere under `src/` and export ordinary named React function components. Paths form navigation groups and stable URLs, e.g. `/?story=components/choice/SingleChoice`; append `&preview=true` for story-only rendering. Stories may import providers, stores, or any application setup. Browser tests live separately in `e2e/`.

Bun 1.4.4 does not expand `import.meta.glob()` in browser builds. `src/generate-story-registry.ts` scans with `Bun.Glob` and creates static imports in `src/story-registry.generated.ts` before serving/building. Bun's HTML dev server fails to define CSS Module imports, so `src/dev-server.ts` serves Bun's browser build and reloads on source edits. Restart `playground` after adding, renaming, or deleting story files. Commit regenerated file after changing story files if running checks directly.

Choice and content-box fixtures follow `src/current/docs/DESIGN.md` and relevant mockups in `design/`. React styles are co-located CSS Modules; `src/gallery.module.css` defines scoped default semantic tokens shared by gallery and standalone preview. Hosts can override tokens on gallery or preview root.

For E2E on this workstation:

```bash
BUN_CHROME_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell" bun run test:e2e
```
