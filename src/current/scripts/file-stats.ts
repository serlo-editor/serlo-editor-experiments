#!/usr/bin/env bun

import { mkdtemp, mkdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve } from "node:path"

import { $ } from "bun"

const packageDir = resolve(import.meta.dirname, "..")
const repoDir = resolve(packageDir, "../..")
const packagePath = relative(repoDir, packageDir)
type Cluster = "Production" | "Tests" | "Test support" | "Configuration" | "Tooling" | "Other"
const clusters: Cluster[] = [
  "Production",
  "Tests",
  "Test support",
  "Configuration",
  "Tooling",
  "Other",
]
type Stats = { files: number; lines: number; changed: number; delta: number; skipped: number }
type Change = { before?: string; after?: string }

async function main() {
  const paths = splitNull(
    (
      await $`git -C ${repoDir} ls-files --cached --others --exclude-standard -z -- ${packagePath}`.quiet()
    ).stdout,
  )
  const existing = await Promise.all(paths.map((path) => Bun.file(join(repoDir, path)).exists()))
  const current = paths.filter((_, index) => existing[index])
  const changes = parseStatus(
    splitNull(
      (
        await $`git -C ${repoDir} status --porcelain=v1 -z --untracked-files=all -- ${packagePath}`.quiet()
      ).stdout,
    ),
  )
  const stats: Record<Cluster, Stats> = {
    Production: { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
    Tests: { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
    "Test support": { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
    Configuration: { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
    Tooling: { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
    Other: { files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
  }
  const currentLines = await countLines(current.map((path) => join(repoDir, path)))

  for (const path of current) {
    const cluster = classify(path)
    const code = currentLines.get(join(repoDir, path))
    stats[cluster].files++
    stats[cluster].lines += code ?? 0
    if (code === undefined) stats[cluster].skipped++
  }

  if (changes.length) {
    const tempDir = await mkdtemp(join(tmpdir(), "file-stats-"))
    try {
      const beforePaths = new Map<string, string>()
      for (const change of changes) {
        if (!change.before) continue
        const snapshot = join(tempDir, change.before)
        await mkdir(dirname(snapshot), { recursive: true })
        const content = (await $`git -C ${repoDir} show ${`HEAD:${change.before}`}`.quiet()).stdout
        await Bun.write(snapshot, content)
        beforePaths.set(change.before, snapshot)
      }
      const beforeLines = await countLines([...beforePaths.values()])

      for (const change of changes) {
        const touched = new Set<Cluster>()
        if (change.before) {
          const cluster = classify(change.before)
          const code = beforeLines.get(beforePaths.get(change.before) ?? "")
          stats[cluster].delta -= code ?? 0
          if (code === undefined) stats[cluster].skipped++
          touched.add(cluster)
        }
        if (change.after) {
          const cluster = classify(change.after)
          const code = currentLines.get(join(repoDir, change.after))
          stats[cluster].delta += code ?? 0
          touched.add(cluster)
        }
        for (const cluster of touched) stats[cluster].changed++
      }
    } finally {
      await rm(tempDir, { recursive: true, force: true })
    }
  }

  const showChanges = changes.length > 0
  const rows = clusters.map((cluster) => ({ label: cluster, ...stats[cluster] }))
  const total = rows.reduce(
    (sum, row) => ({
      label: "Total",
      files: sum.files + row.files,
      lines: sum.lines + row.lines,
      changed: sum.changed + row.changed,
      delta: sum.delta + row.delta,
      skipped: sum.skipped + row.skipped,
    }),
    { label: "Total", files: 0, lines: 0, changed: 0, delta: 0, skipped: 0 },
  )
  total.changed = changes.length
  const columns = ["Cluster", "Files", "Code lines", ...(showChanges ? ["Changed", "Δ lines"] : [])]
  console.log(columns.map((column, i) => (i ? column.padStart(11) : column.padEnd(14))).join(" "))
  for (const row of [...rows, total]) {
    const values = [
      row.files,
      row.lines,
      ...(showChanges ? [row.changed, row.delta >= 0 ? `+${row.delta}` : row.delta] : []),
    ]
    console.log(
      [row.label.padEnd(14), ...values.map((value) => String(value).padStart(11))].join(" "),
    )
  }
  if (rows.reduce((count, row) => count + row.changed, 0) > total.changed)
    console.log("Cross-cluster renames appear in both affected cluster rows.")
  if (total.skipped)
    console.log(
      `cloc skipped ${total.skipped} file count(s), including HEAD versions; code lines may be incomplete.`,
    )
}

function classify(path: string): Cluster {
  const local = relative(packageDir, join(repoDir, path))
  const name = basename(local)
  if (/\.spec\.tsx?$/.test(name)) return "Tests"
  if (local.startsWith("src/test-utils/")) return "Test support"
  if (
    name === "package.json" ||
    /^tsconfig.*\.json$/.test(name) ||
    /\.config\.[cm]?[jt]sx?$/.test(name)
  )
    return "Configuration"
  if (local.startsWith("scripts/")) return "Tooling"
  if (local.startsWith("src/") && /\.tsx?$/.test(name)) return "Production"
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
  const result = new Map<string, number>()
  for (const file of files) {
    const record = Object.entries(report).find(([key]) => key === file)?.[1]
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
