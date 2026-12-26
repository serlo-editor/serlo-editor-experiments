import { expect, test } from "bun:test"
import { cp, mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { $ } from "bun"

test("prints staged, unstaged, and untracked patches in review order", async () => {
  const repo = await mkdtemp(join(tmpdir(), "review-diff-"))
  const core = "src/current/src/core[1].ts"
  const newCore = "src/current/src/new-core.ts"
  const block = "src/current/src/blocks/example.ts"
  const css = "src/current/src/editor.css"
  const docs = "docs/editor.md"
  const script = "src/current/scripts/review-diff.ts"
  const write = (path: string, text: string) => Bun.write(join(repo, path), `${text}\n`)
  const git = (args: string[]) => $`git -C ${repo} ${args}`.quiet()

  try {
    await git(["init", "--quiet"])
    for (const file of ["review-diff.ts", "review-files.ts"]) {
      await cp(join(import.meta.dirname, file), join(repo, "src/current/scripts", file))
    }
    await write(".gitignore", "*.ignored.ts")
    for (const path of [core, block, css, docs, "docs/notes.txt", "outside.ts"]) {
      await write(path, "before")
    }
    await git(["add", "."])
    await git([
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "--quiet",
      "-m",
      "initial",
    ])
    await write(block, "staged block")
    await git(["add", "--", block])
    await write(core, "unstaged core")
    await write(newCore, "untracked core")
    await rm(join(repo, css))
    await write(docs, "updated docs")
    await write("docs/notes.txt", "out of scope")
    await write("outside.ts", "out of scope")
    await write("src/current/src/local.ignored.ts", "ignored")

    const patch = await $`${process.execPath} ${script}`.cwd(repo).text()

    expect(patch.split("\n").filter((line) => line.startsWith("diff --git "))).toEqual(
      [core, newCore, block, css, docs].map((path) => `diff --git a/${path} b/${path}`),
    )
    expect(patch).toContain("\n+unstaged core\n")
    expect(patch).toContain("\n+untracked core\n")
    expect(patch).toContain("\n+staged block\n")
    expect(patch).toContain("\n+++ /dev/null\n")
    expect(patch).toContain("\n+updated docs\n")
  } finally {
    await rm(repo, { recursive: true, force: true })
  }
})
