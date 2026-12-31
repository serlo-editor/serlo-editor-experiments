# Serlo Editor experiments

Small Vite/React/TypeScript experiments in one Bun workspace for creating the Serlo Editor.

## Learnings

Design notes and learnings from experiments live in [`learnings/`](./learnings/).

## Create

```bash
bun run new <template> <name-of-experiment>
```

Templates include `react` and `ts`. Use `current` to copy `src/current/` into a new experiment (excluding `node_modules`).

Names must be kebab-case.

## Check and fix

```bash
bun run check
bun run fix
bun run test
```

`fix` applies lint and formatting fixes, then runs checks.

## Run

```bash
bun --cwd src/<name> run dev
```

## Build

```bash
bun --cwd src/<name> run build
```

## GitHub Pages

The [experiments site](https://serlo-editor.github.io/serlo-editor-experiments/) includes [branch previews](https://serlo-editor.github.io/serlo-editor-experiments/previews/) for successfully built branches on `origin`. Pushes update the affected sites. The **Clean up stale branch previews** workflow removes previews for deleted branches on Mondays at 03:23 UTC. If the last deployment artifact cannot be restored, the site is rebuilt from the branches that still exist, so deleted previews may disappear sooner. Preview links are posted to open same-repository PRs once their branch preview is published.

Enable **Settings → Pages → Source: GitHub Actions** once. In **Actions → Deploy GitHub Pages**, run the workflow on `main` with **Rebuild all branches, including failed previews** to retry failed previews or apply shared build configuration changes. Otherwise, a failed preview is retried only when its commit changes or the previous deployment artifact can no longer be reused.
