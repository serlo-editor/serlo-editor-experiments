# `src/current` guide

## Task guides

Consult only the guides relevant to the task:

- Editor UI: follow [design](docs/DESIGN.md) and [component styling](docs/COMPONENT_STYLING.md).
- Bun APIs, build tooling, or tests: consult the [Bun reference](docs/BUN.md).
- Unit test naming and grouping: follow the [unit test guide](docs/UNIT_TESTS.md).
- Stories or browser E2E tests: follow the [gallery E2E guide](docs/E2E_TESTS.md).
- Listing, creating, or retrieving issues: follow the [GitHub issues guide](docs/GITHUB_ISSUES.md).

## Debugging and verification

- Investigate the root cause before attempting a fix. After two failed attempts, stop and reassess the diagnosis.
- Run focused checks after each coherent implementation step. While debugging, run only tests and checks relevant to the failure.
- Save full diagnostics to temporary files. Print only errors and concise test summaries.
- Before finishing, run `bun run --cwd src/current --silent fix` from the repository root.
