#!/usr/bin/env bun

/**
 * Count files and cloc code lines by cluster in src/current and repository documentation.
 * Show net changes against HEAD for staged, unstaged, and non-ignored untracked files.
 * Requires Git and cloc; run with `bun run --cwd src/current file-stats`.
 */

import { mkdtemp, mkdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"

import { $ } from "bun"

const packageDir = resolve(import.meta.dirname, "..")
const repoDir = resolve(packageDir, "../..")
const packagePath = relative(repoDir, packageDir)
type Cluster =
  | "Blocks"
  | "Core"
  | "Production CSS"
  | "Non-prod CSS"
  | "Tests"
  | "E2E-Tests"
  | "Stories"
  | "Test support"
  | "Configuration"
  | "Documentation"
  | "Tooling"
  | "Other"
const clusters: Cluster[] = [
  "Blocks",
  "Core",
  "Production CSS",
  "Non-prod CSS",
  "Tests",
  "E2E-Tests",
  "Stories",
  "Test support",
  "Configuration",
  "Documentation",
  "Tooling",
  "Other",
]
type Stats = {
  files: number
  deltaFiles: number
  lines: number
  deltaLines: number
  skipped: number
}
type Change = { before?: string; after?: string }

async function main() {
  const paths = splitNull(
    (
      await $`git -C ${repoDir} ls-files --cached --others --exclude-standard -z -- ${packagePath} docs AGENTS.md README.md`.quiet()
    ).stdout,
  ).filter(includedPath)
  const existing = await Promise.all(paths.map((path) => Bun.file(join(repoDir, path)).exists()))
  const current = paths.filter((_, index) => existing[index])
  const changes = parseStatus(
    splitNull(
      (
        await $`git -C ${repoDir} status --porcelain=v1 -z --untracked-files=all -- ${packagePath} docs AGENTS.md README.md`.quiet()
      ).stdout,
    ),
  )
    .map((change) => ({
      ...(change.before && includedPath(change.before) ? { before: change.before } : {}),
      ...(change.after && includedPath(change.after) ? { after: change.after } : {}),
    }))
    .filter((change) => change.before || change.after)
  const stats = await collectStats(current, changes)
  printStats(stats, changes.length > 0)
}

async function collectStats(current: string[], changes: Change[]): Promise<Record<Cluster, Stats>> {
  const stats: Record<Cluster, Stats> = {
    Blocks: emptyStats(),
    Core: emptyStats(),
    "Production CSS": emptyStats(),
    "Non-prod CSS": emptyStats(),
    Tests: emptyStats(),
    "E2E-Tests": emptyStats(),
    Stories: emptyStats(),
    "Test support": emptyStats(),
    Configuration: emptyStats(),
    Documentation: emptyStats(),
    Tooling: emptyStats(),
    Other: emptyStats(),
  }
  const currentLines = await countLines(current.map((path) => join(repoDir, path)))

  for (const path of current) {
    const cluster = classify(path)
    const code = currentLines.get(join(repoDir, path))
    stats[cluster].files++
    stats[cluster].lines += code ?? 0
    if (code === undefined) stats[cluster].skipped++
  }

  if (!changes.length) return stats

  const tempDir = await mkdtemp(join(tmpdir(), "file-stats-"))
  try {
    const beforePaths: string[] = []
    for (const change of changes) {
      if (!change.before) continue
      const snapshot = join(tempDir, change.before)
      await mkdir(dirname(snapshot), { recursive: true })
      const content = (await $`git -C ${repoDir} show ${`HEAD:${change.before}`}`.quiet()).stdout
      await Bun.write(snapshot, content)
      beforePaths.push(snapshot)
    }
    const beforeLines = await countLines(beforePaths)

    for (const change of changes) {
      if (change.before) {
        const cluster = classify(change.before)
        const code = beforeLines.get(join(tempDir, change.before))
        stats[cluster].deltaFiles--
        stats[cluster].deltaLines -= code ?? 0
        if (code === undefined) stats[cluster].skipped++
      }
      if (change.after) {
        const cluster = classify(change.after)
        const code = currentLines.get(join(repoDir, change.after))
        stats[cluster].deltaFiles++
        stats[cluster].deltaLines += code ?? 0
      }
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
  return stats
}

function emptyStats(): Stats {
  return { files: 0, deltaFiles: 0, lines: 0, deltaLines: 0, skipped: 0 }
}

function printStats(stats: Record<Cluster, Stats>, showChanges: boolean): void {
  const rows = clusters.map((cluster) => ({ label: cluster, ...stats[cluster] }))
  const total = rows.reduce(
    (sum, row) => ({
      label: "Total",
      files: sum.files + row.files,
      deltaFiles: sum.deltaFiles + row.deltaFiles,
      lines: sum.lines + row.lines,
      deltaLines: sum.deltaLines + row.deltaLines,
      skipped: sum.skipped + row.skipped,
    }),
    { label: "Total", ...emptyStats() },
  )
  const groupWidth = showChanges ? 25 : 12
  const widths = [14, groupWidth, groupWidth]
  const border = (left: string, middle: string, right: string) =>
    `${left}${widths.map((width) => "─".repeat(width + 2)).join(middle)}${right}`
  const cells = (values: string[]) => `│ ${values.join(" │ ")} │`
  const heading = [
    "Cluster".padEnd(14),
    ["Files".padStart(12), ...(showChanges ? ["Δ files".padStart(12)] : [])].join(" "),
    ["Code lines".padStart(12), ...(showChanges ? ["Δ code lines".padStart(12)] : [])].join(" "),
  ]
  const emphasis = Bun.color("white", "ansi") ? "\x1b[1;3m" : ""
  const printRow = (row: Stats & { label: string }) => {
    const text = cells([
      row.label.padEnd(14),
      [String(row.files).padStart(12), ...(showChanges ? [formatDelta(row.deltaFiles)] : [])].join(
        " ",
      ),
      [String(row.lines).padStart(12), ...(showChanges ? [formatDelta(row.deltaLines)] : [])].join(
        " ",
      ),
    ])
    console.log(
      emphasis && (row.label === "Blocks" || row.label === "Core" || row.label === "Total")
        ? `${emphasis}${text}\x1b[22;23m`
        : text,
    )
  }

  console.log(border("┌", "┬", "┐"))
  console.log(cells(heading))
  console.log(border("├", "┼", "┤"))
  for (const row of rows) printRow(row)
  console.log(border("├", "┼", "┤"))
  printRow(total)
  console.log(border("└", "┴", "┘"))
  if (total.skipped)
    console.log(
      `cloc skipped ${total.skipped} file count(s), including HEAD versions; code lines may be incomplete.`,
    )
}

function formatDelta(value: number): string {
  const text = (value > 0 ? `+${value}` : String(value)).padStart(12)
  if (value === 0) return text
  const color = Bun.color(value > 0 ? "green" : "red", "ansi")
  return color ? `${color}${text}\x1b[39m` : text
}

function includedPath(path: string): boolean {
  return (
    path.startsWith(`${packagePath}/`) ||
    path === "AGENTS.md" ||
    path === "README.md" ||
    (path.startsWith("docs/") && path.endsWith(".md"))
  )
}

function classify(path: string): Cluster {
  const local = relative(packageDir, join(repoDir, path))
  const name = basename(local)
  if (name.endsWith(".css"))
    return local.startsWith("src/") &&
      !name.includes(".stories.") &&
      !local.startsWith("src/test-utils/")
      ? "Production CSS"
      : "Non-prod CSS"
  if (local.startsWith("gallery/")) return "Tooling"
  if (
    path === "AGENTS.md" ||
    path === "README.md" ||
    local === "AGENTS.md" ||
    local === "README.md" ||
    ((path.startsWith("docs/") || local.startsWith("docs/")) && name.endsWith(".md"))
  )
    return "Documentation"
  if (/\.spec\.tsx?$/.test(name)) return "Tests"
  if (name.endsWith(".stories.e2e.ts")) return "E2E-Tests"
  if (name.endsWith(".stories.tsx")) return "Stories"
  if (local.startsWith("src/test-utils/")) return "Test support"
  if (
    name === "package.json" ||
    /^tsconfig.*\.json$/.test(name) ||
    /\.config\.[cm]?[jt]sx?$/.test(name)
  )
    return "Configuration"
  if (local.startsWith("scripts/")) return "Tooling"
  if (local.startsWith("src/blocks/")) return "Blocks"
  if (local.startsWith("src/") && /\.tsx?$/.test(name)) return "Core"
  return "Other"
}

function parseStatus(parts: string[]): Change[] {
  const changes: Change[] = []
  for (let i = 0; i < parts.length; i++) {
    const entry = parts[i]
    if (!entry) continue
    const status = entry.slice(0, 2)
    const path = entry.slice(3)
    const original = /[RC]/.test(status) ? parts[++i] : path
    const deleted = status.includes("D")
    changes.push({
      ...(status !== "??" && !/[AC]/.test(status) && original ? { before: original } : {}),
      ...(!deleted ? { after: path } : {}),
    })
  }
  return changes
}

async function countLines(files: string[]): Promise<Map<string, number>> {
  if (!files.length) return new Map()
  const output = (await $`cloc --json --by-file --skip-uniqueness ${files}`.quiet()).stdout
  const report: unknown = JSON.parse(new TextDecoder().decode(output))
  if (typeof report !== "object" || report === null) throw new Error("Invalid cloc output")
  const records = new Map(Object.entries(report))
  const result = new Map<string, number>()
  for (const file of files) {
    const record = records.get(file)
    if (
      typeof record === "object" &&
      record !== null &&
      "code" in record &&
      typeof record.code === "number"
    ) {
      result.set(file, record.code)
    }
  }
  return result
}

function splitNull(bytes: Uint8Array): string[] {
  return new TextDecoder().decode(bytes).split("\0").filter(Boolean)
}

await main()
