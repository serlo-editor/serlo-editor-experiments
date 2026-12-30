# Repository guide

## Scope and workflow

- Read `README.md` for the repository’s purpose and structure.
- Experiments are independent. Read an experiment only if the user explicitly asks you to work with it or links to it in the conversation.
- Start with the files named by the user and the relevant diff. Expand the investigation only to answer a concrete question whose answer could change the implementation or its verification. Stop investigating once you have enough information to make the change confidently.
- When practical, batch independent tool calls and group related edits into one call per file.
- Skip unrelated fixes and refactors. Stop once the acceptance criteria are met.

## Creating experiments

Run `bun run new <template> <name>` with `ts` or `react` as the template and a kebab-case name. The experiment path must be `src/YYYY-MM-DD-<name>`.

## Code and tests

- Order functions from general to concrete: callers before their helpers.
- Prefer accurate types and inference. Use TypeScript `as` assertions only for runtime guarantees the type system cannot express.
- Validate data outside TypeScript’s guarantees (such as persisted or remote data) and invalid values the types allow. Don’t add runtime checks or tests for arguments TypeScript already rejects.
- Test each module’s public behavior in its own spec. Assert observable results, not implementation details or other modules’ internals. Minimize redundant cases. Keep type tests when types are the contract, as with branded types.

## Local development

Use `$TMPDIR` for temporary files.

Use port 3000 by default for dev servers.

For browser E2E on this workstation, use `Bun.WebView` with Playwright’s installed Chrome headless shell, not the Playwright API or a separate Chromium installation:

- Set `BUN_CHROME_PATH="$HOME/.cache/ms-playwright/chromium_headless_shell-1223/chrome-headless-shell-linux64/chrome-headless-shell"`.
- Pass `argv: ["--no-sandbox", "--disable-dev-shm-usage"]` to the Chrome backend.

## Verification

After changes, run the applicable command from the repository root:

- Repository-wide changes: `bun run --silent fix`
- Experiment changes: `bun run --cwd <package-path> --silent fix`

Report optional check failures without troubleshooting them. Don’t restate the requirements.
