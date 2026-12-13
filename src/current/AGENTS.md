# AGENTS

## Task guides

- Editor UI: follow [design](docs/DESIGN.md) and [component styling](docs/COMPONENT_STYLING.md).
- Bun APIs, build tooling, or tests: consult [Bun reference](docs/BUN.md).
- Stories or browser E2E tests: follow [gallery E2E guide](docs/E2E_TESTS.md).

## Workflow

- Read only relevant files and skills. Start with targeted sections of large files and reuse context instead of rereading unchanged code.
- Batch independent reads and other independent tool calls when practical. Group related edits into one call per file.
- Investigate the root cause before attempting a fix. After two failed attempts, stop and reassess the diagnosis.
- Keep fixes and refactors within the agreed scope. Stop once the acceptance criteria are met.

## Verification

- After each coherent set of changes, run `bun run --cwd src/current --silent fix` from the repo root.
- Report optional check failures without troubleshooting. Don't restate requirements.
