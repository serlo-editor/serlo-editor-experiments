# AGENTS

When implementing or modifying editor UI, follow the [editor design guide](docs/DESIGN.md) and [component styling conventions](docs/COMPONENT_STYLING.md).

- Consult [Bun reference](docs/BUN.md) when working with Bun APIs, build tooling, or tests.
- Follow [gallery E2E test guide](docs/E2E_TESTS.md) when writing stories or browser E2E tests.

## Token efficiency

- Do not explore files unrelated to task.
- Reuse context already provided.
- Read targeted file sections before entire large files.
- Batch independent tool calls where practical.
- Do not load skills unless directly relevant.
- Avoid repeating requirements in responses.
- Stop when acceptance criteria are met.
- Do not fix unrelated problems.
- If optional verification fails, report instead of troubleshooting.
