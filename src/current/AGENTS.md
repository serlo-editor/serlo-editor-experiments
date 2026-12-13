# AGENTS

## Task guides

- Editor UI: follow [design](docs/DESIGN.md) and [component styling](docs/COMPONENT_STYLING.md).
- Bun APIs, build tooling, or tests: consult [Bun reference](docs/BUN.md).
- Stories or browser E2E tests: follow [gallery E2E guide](docs/E2E_TESTS.md).

## Verification

- After changes, run `bun run --cwd src/current --silent fix` from repo root.

## Token efficiency

- Reuse context. Read only relevant files and skills; start with targeted sections of large files.
- Combine related edits to one file and batch independent file edits and other tool calls when practical.
- Skip unrelated fixes. Stop once acceptance criteria are met.
- Report optional check failures without troubleshooting. Don't restate requirements.
