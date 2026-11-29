# Gallery E2E tests

## Stories

- Put browser scenarios in `src/**/*.stories.tsx`. Gallery discovers files with that ending.
- Export each scenario as a **named React component function** (for example, `export function Authoring()` and `export function Learner()`). Gallery treats exported functions as stories; keep setup helpers and fixtures unexported. See [`RichTextBlock.stories.tsx`](../src/blocks/RichTextBlock.stories.tsx).
- Story URL uses path relative to `src/`, without `.stories.tsx`, followed by export name: `http://localhost:3000/?story=blocks/RichTextBlock/Authoring`.

## Browser tests

- Place test next to story with ending **`.stories.e2e.ts`**, for example [`RichTextBlock.stories.e2e.ts`](../src/blocks/RichTextBlock.stories.e2e.ts). This ending keeps browser tests out of default `bun test src` discovery; run them explicitly.
- Use `bun:test` and **`Bun.WebView`** with Chrome backend, not Happy DOM or Playwright. Start gallery via `bun run gallery` on port 3000, wait for it to respond, and kill spawned server in `afterAll`. See linked test for setup.
- In test, create `await using view = new Bun.WebView({ backend: "chrome", headless: true, argv: ["--no-sandbox", "--disable-dev-shm-usage"] })`; navigate to story URL and assert observable DOM and interactions using `view.evaluate()` or `view.click()`. `await using` closes view after test.
- Run existing example from repository root with workstation Chrome binary:

```sh
BUN_CHROME_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell" bun run --cwd src/current test:e2e
```

For new tests, run `bun test ./src/path/to/name.stories.e2e.ts` from `src/current` with same `BUN_CHROME_PATH` (current `test:e2e` script targets only rich-text test). See [Bun reference](BUN.md) for WebView and test runner docs.
