# Gallery E2E tests

## Stories

- Put browser scenarios in `src/**/*.stories.tsx`. Gallery discovers files with that ending.
- Export each scenario as a **named React component function** (for example, `export function Authoring()` and `export function Learner()`). Gallery treats exported functions as stories; keep setup helpers and fixtures unexported. See [`RichTextBlock.stories.tsx`](../src/blocks/rich-text/RichTextBlock.stories.tsx).
- Story URL uses path relative to `src/`, without `.stories.tsx`, followed by export name: `http://localhost:3000/?story=blocks/rich-text/RichTextBlock/Authoring`.

## Browser tests

- Place test next to story with ending **`.stories.e2e.ts`**, for example [`RichTextBlock.stories.e2e.ts`](../src/blocks/rich-text/RichTextBlock.stories.e2e.ts). This ending keeps browser tests out of default `bun test src` discovery; run them explicitly.
- Use `bun:test` and **`Bun.WebView`** with Chrome backend, not Happy DOM or Playwright. `bun run test:e2e` discovers all `src/**/*.stories.e2e.ts` files, starts gallery once on port 3000 if port is free, waits for it to respond, runs tests, then stops only server it started. Tests share gallery; do not start or stop it in test files.
- Use `testStory(storyId, name, async (view) => { … })` from [`@editor/test-utils/gallery-e2e`](../src/test-utils/gallery-e2e.ts). It opens a fresh Chrome view, waits for the story to render, and closes the view after the test. Use `view.click()` for interactions, `waitForText(view, selector, text)` for asynchronous content, and `hasElement(view, selector)` or `view.evaluate()` for DOM assertions.
- Run existing example from repository root with workstation Chrome binary:

```sh
BUN_CHROME_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell" bun run --cwd src/current test:e2e
```

New tests are picked up by `bun run test:e2e` automatically. For a single test file, start gallery separately and run `bun test ./src/path/to/name.stories.e2e.ts` from `src/current` with same `BUN_CHROME_PATH`. See [Bun reference](BUN.md) for WebView and test runner docs.
