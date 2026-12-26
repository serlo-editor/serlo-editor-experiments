#!/usr/bin/env bun

/** Show the net Git patch against HEAD in file-stats order, including untracked files. */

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
  const [tracked, untracked] = await Promise.all([
    $`git -C ${repoDir} diff --name-only --no-renames -z HEAD -- ${reviewPathspecs}`.quiet(),
    $`git -C ${repoDir} ls-files --others --exclude-standard -z -- ${reviewPathspecs}`.quiet(),
  ])
  const trackedByCluster = Map.groupBy(splitNull(tracked.stdout).filter(includedPath), classify)
  const untrackedByCluster = Map.groupBy(splitNull(untracked.stdout).filter(includedPath), classify)

  for (const cluster of clusters) {
    const paths = trackedByCluster.get(cluster)
    if (paths) await printDiff(["HEAD", "--", ...paths])
    for (const path of untrackedByCluster.get(cluster) ?? []) {
      await printDiff(["--no-index", "--", "/dev/null", path], 1)
    }
  }
}

async function printDiff(args: string[], changesExitCode = 0) {
  const process = Bun.spawn(
    ["git", "--no-pager", "--literal-pathspecs", "diff", "--no-ext-diff", ...args],
    { cwd: repoDir, stdout: "inherit", stderr: "inherit" },
  )
  const exitCode = await process.exited
  if (exitCode !== 0 && exitCode !== changesExitCode) {
    throw new Error(`git diff exited with status ${exitCode}`)
  }
}

await main()
