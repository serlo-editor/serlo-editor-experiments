# Bun component playground

```sh
bun run playground        # Bun HTML dev server with HMR (defaults to port 3000)
bun run playground:build  # static site at dist/playground/index.html
bun run test              # unit tests only
bun run test:e2e          # builds playground, serves it on localhost:3000, closes server
```

Open `?story=components/multiple-choice/Answer` or add `&preview=true` for standalone view. Deploy `dist/playground/` as static files; query-only links and relative asset URLs work in subdirectories. Production `src/index.html` does not import stories.

Add named React function exports to co-located `*.stories.tsx` files. Bun 1.4.4 does **not** expand `import.meta.glob()` during bundling, so `playground:prepare` uses `Bun.Glob` to generate `stories.generated.ts` with static imports. Existing story edits hot reload; restart `playground` after adding or removing story files. No story registration is needed.

## Design reference

Exercise cards (single/multiple choice, text answer, free text and gaps), content box, spoiler and table follow screenshots in repository `design/`. Choice editing story uses split editor/phone-preview layout from `design/split-view.png`. Image gallery, image drag-and-drop and GeoGebra screenshots are not implemented: repository has screenshots, not source media or GeoGebra content; rendering screenshots as components would not demonstrate real behavior.

Reset remounts story tree (local React state, effects and providers); module-level state, browser storage and external storage are not cleared. Create mutable fixtures inside each story when isolation matters. Error boundary catches render/lifecycle errors, not module-import failures, event handlers or asynchronous errors. Stories share page CSS and document; use iframe isolation only if needed later.

Browser tests require Bun.WebView and Chrome/Chromium. For CI, install Chrome or Playwright's **chrome-headless-shell** binary and set `BUN_CHROME_PATH` to its executable. On this workstation:

```sh
BUN_CHROME_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell" bun run test:e2e
```

Tests use Chrome backend with `--no-sandbox` and `--disable-dev-shm-usage`; run only in trusted CI. Tests default to port 3000; set `PLAYGROUND_TEST_PORT=3001` if development server already occupies it. Do not publish private data or environment secrets in stories.
