#!/usr/bin/env bun

/** Show the net Git patch against HEAD in file-stats order, paging through less in a terminal. */

import { mkdtemp, open, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { $ } from "bun"

import {
  classify,
  clusters,
  includedPath,
  repoDir,
  reviewPathspecs,
  splitNull,
} from "./review-files"

async function main() {
  const less = process.stdin.isTTY && process.stdout.isTTY && Bun.which("less")
  if (less) await pageDiff(less)
  else await printReviewDiff()
}

async function pageDiff(less: string) {
  const dir = await mkdtemp(join(tmpdir(), "review-diff-"))
  try {
    const path = join(dir, "review.diff")
    const file = await open(path, "w")
    try {
      await printReviewDiff(file.fd)
    } finally {
      await file.close()
    }
    const pager = Bun.spawn([less, "-FRX", "--", path], {
      stdin: "inherit",
      stdout: "inherit",
      stderr: "inherit",
    })
    process.exitCode = await pager.exited
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

async function printReviewDiff(output?: number) {
  const [tracked, untracked] = await Promise.all([
    $`git -C ${repoDir} diff --name-only --no-renames -z HEAD -- ${reviewPathspecs}`.quiet(),
    $`git -C ${repoDir} ls-files --others --exclude-standard -z -- ${reviewPathspecs}`.quiet(),
  ])
  const trackedByCluster = Map.groupBy(splitNull(tracked.stdout).filter(includedPath), classify)
  const untrackedByCluster = Map.groupBy(splitNull(untracked.stdout).filter(includedPath), classify)

  for (const cluster of clusters) {
    const paths = trackedByCluster.get(cluster)
    if (paths) await printDiff(["HEAD", "--", ...paths], output)
    for (const path of untrackedByCluster.get(cluster) ?? []) {
      await printDiff(["--no-index", "--", "/dev/null", path], output, 1)
    }
  }
}

async function printDiff(args: string[], output: number | undefined, changesExitCode = 0) {
  const color = output === undefined ? [] : ["--color=always"]
  const git = Bun.spawn(
    ["git", "--no-pager", "--literal-pathspecs", "diff", "--no-ext-diff", ...color, ...args],
    { cwd: repoDir, stdout: output ?? "inherit", stderr: "inherit" },
  )
  const exitCode = await git.exited
  if (exitCode !== 0 && exitCode !== changesExitCode) {
    throw new Error(`git diff exited with status ${exitCode}`)
  }
}

await main()
