# Gallery stories and browser tests

## Add a story

In `src/**/*.stories.tsx`, export each scenario as a named React component function, e.g. `export function Default()`. The gallery treats every exported function as a story. Keep helpers and fixtures private. Add another story only for different starting content, not for another mode: switch modes with the select in the title bar or Alt/Option + 1–4, or in tests with `switchMode(view, mode)`. A file with a single story appears in the sidebar under its file name only. To show another name than the file name, export it as `title`, e.g. `export const title = "serlo.org Content"`.

For the **story ID**, remove `src/` and `.stories.tsx` from the path, then append `/` and the export name. For [`RichTextBlock.stories.tsx`](../src/blocks/rich-text/RichTextBlock.stories.tsx), use `blocks/rich-text/RichTextBlock/Default` in both [`?story=`](http://localhost:3000/?story=blocks/rich-text/RichTextBlock/Default) and `testStory`.

## Test a story

Place each test beside its story, replacing `.stories.tsx` with `.stories.e2e.ts` (e.g. [`RichTextBlock.stories.e2e.ts`](../src/blocks/rich-text/RichTextBlock.stories.e2e.ts)). This suffix keeps browser tests out of default `bun test src` discovery.

Use `bun:test` and [`@editor/test-utils/gallery-e2e`](../src/test-utils/gallery-e2e.ts), not Happy DOM or the Playwright API. `testStory(storyId, name, async (view) => { … })` opens a fresh Chrome `Bun.WebView`, waits for the story to render and closes the view after the test. The gallery server is shared; never start or stop it in a test file.

- Interact with `view.click()`. Use `clickInView(view, selector)` when the target may be off-screen: Bun's selector click does not scroll it into view. Use `replaceText(view, selector, text)` to overwrite a single-line field.
- Wait for asynchronous content with `waitForText(view, selector, text)`.
- Assert immediate DOM state with `expectElement(view, selector)` or `expectNoElement(view, selector)`. Use CSS selectors like `:focus` and `:checked` to express state.
- Use `setWidth(view, selector, width)` for container-width tests (pixels), `getRect(view, selector)` and `isBelow(view, selector, reference)` for layout, and `getStyle(view, selector, property)` for computed CSS values.
- Use `view.evaluate()` for checks specific to one scenario.

For UI changes, see the [browser review checklist](DESIGN.md#browser-review).

## Run browser tests

[Bun discovers installed Chrome-family browsers and checks the Playwright cache](https://bun.com/docs/runtime/webview#finding-the-chrome-executable). If it picks the wrong browser, export `BUN_CHROME_PATH` with the absolute path to a working executable. To run `test:e2e` without exporting it in your shell, set `BUN_CHROME_PATH=/absolute/path/to/chrome` in the gitignored `src/current/.env.local`.

**All browser tests:**

```sh
bun run --cwd src/current test:e2e
```

The runner discovers `src/**/*.stories.e2e.ts`, starts the gallery if port 3000 is free, waits for it to respond and stops only the server it started. If the port is occupied, make sure it serves the intended gallery. Do not run independent suites against the same fixed port.

**Filter by story:** Supply any substring of the story ID. ASCII letters match case-insensitively. The runner manages the gallery server as above and runs all tests for matching stories, wherever they are located.

```sh
bun run --cwd src/current test:e2e single
```

This matches all stories with `single` in their ID, including those under `single-choice`. Use a longer substring to narrow the selection. Pass multiple filters to run tests matching any of them:

```sh
bun run --cwd src/current test:e2e blocks/free-text/FreeText/SubmittedAnswer blocks/worksheet/Worksheet/Mixed
```

The run fails if no tests match any supplied filter. If at least one filter matches, other filters without matching tests are not reported.

**One file:** Start the gallery separately on port 3000. If you need a browser override, export `BUN_CHROME_PATH` in your shell; direct `bun test` does not load `.env.local`.

```sh
cd src/current
bun test ./src/blocks/rich-text/RichTextBlock.stories.e2e.ts
```

When changing the browser harness, keep the Chrome backend arguments `argv: ["--no-sandbox", "--disable-dev-shm-usage"]`. See the [Bun testing reference](BUN.md#testing-and-tooling).
