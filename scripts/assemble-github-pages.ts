// Assemble one Pages site from origin/main and branch previews. Reuse unchanged
// builds from the last successful deployment and emit workflow outputs only on changes.
import { existsSync } from "node:fs"
import { appendFile, lstat, mkdir, mkdtemp, readdir, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { getegid, geteuid } from "node:process"

import { escapeHtml, getPagesBasePath, previewPath, renderPagesIndex } from "./pages-index"

const manifestFile = "pages-build-manifest.json"
const manifestVersion = 1
const shaPattern = /^[a-f0-9]{40}$/

interface BranchBuild {
  sha: string
  status: "built" | "failed"
}

async function main() {
  const basePath = getPagesBasePath()
  const branches = remoteBranches()
  const origin = run("git", ["remote", "get-url", "origin"])
  const temp = await mkdtemp(join(process.env.RUNNER_TEMP || tmpdir(), "pages-"))
  const site = join(temp, "site")
  const fullRebuild = process.env.PAGES_FULL_REBUILD === "true"
  const prunePreviews = process.env.PAGES_PRUNE_PREVIEWS === "true"
  // Even a full rebuild needs the artifact to keep previews of deleted branches.
  const previous = await restoreSite(temp, site, basePath)
  if (!previous) {
    console.info("No reusable Pages artifact; building all remote branches.")
    await rm(site, { recursive: true, force: true })
  }

  const results = new Map<string, BranchBuild>()
  const summary = {
    Built: new Array<string>(),
    Reused: new Array<string>(),
    Deleted: new Array<string>(),
    Failed: new Array<string>(),
    "Failed previously (skipped)": new Array<string>(),
  }
  try {
    for (const [name, old] of previous ?? []) {
      if (branches.has(name)) continue
      if (prunePreviews) {
        await rm(join(site, previewPath(name)), { recursive: true, force: true })
        summary.Deleted.push(name)
      } else {
        results.set(name, old)
      }
    }

    for (const [name, sha] of branches) {
      const old = previous?.get(name)
      if (!fullRebuild && old?.sha === sha) {
        results.set(name, old)
        summary[old.status === "built" ? "Reused" : "Failed previously (skipped)"].push(name)
        continue
      }

      const isMain = name === "main"
      const path = isMain ? "" : previewPath(name)
      const destination = join(site, path)
      if (!isMain) await rm(destination, { recursive: true, force: true })
      const output = join(temp, "built")
      try {
        await buildBranch({ origin, name, sha, basePath: `${basePath}${path}`, temp, output })
      } catch (error) {
        console.error(`Build failed for ${JSON.stringify(name)}:`, error)
        summary.Failed.push(name)
        if (isMain) throw error
        results.set(name, { sha, status: "failed" })
        continue
      }

      if (isMain) {
        // Replacing the root must not discard previews restored from the artifact.
        const previews = join(site, "previews")
        if (existsSync(previews)) await rename(previews, join(output, "previews"))
        await rm(site, { recursive: true, force: true })
      } else {
        await mkdir(dirname(destination), { recursive: true })
      }
      await rename(output, destination)
      results.set(name, { sha, status: "built" })
      summary.Built.push(name)
    }
  } finally {
    const details = Object.entries(summary).map(
      ([label, names]) =>
        `### ${label} (${names.length})\n${names.map((name) => `- <code>${escapeHtml(name)}</code>\n`).join("")}`,
    )
    const text = `## GitHub Pages branches\n\n${details.join("\n")}\n`
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, text)
  }

  // Record fresh failures too so unchanged failed commits aren't retried on every run.
  if (!summary.Built.length && !summary.Deleted.length && !summary.Failed.length) return
  // Reconcile missing PR comments even for previews reused from the last deployment.
  const previews = [...results]
    .filter(([name, build]) => name !== "main" && build.status === "built")
    .map(([name]) => [name, previewPath(name)] as const)
  await writePreviewsIndex(site, basePath, previews)
  await writeFile(
    join(site, manifestFile),
    JSON.stringify({ version: manifestVersion, basePath, branches: [...results] }),
  )
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(
      process.env.GITHUB_OUTPUT,
      `site=${site}\npreviews=${JSON.stringify(previews)}\n`,
    )
  }
}

function remoteBranches() {
  const branches = new Map<string, string>()
  for (const line of run("git", ["ls-remote", "--heads", "origin"]).split("\n")) {
    const [sha, ref] = line.split("\t")
    if (!sha || !shaPattern.test(sha) || !ref?.startsWith("refs/heads/")) {
      throw new Error("Unexpected branch in git ls-remote output")
    }
    branches.set(ref.slice("refs/heads/".length), sha)
  }
  const mainSha = branches.get("main")
  if (!mainSha) throw new Error("origin has no main branch")
  // Build main first: if it fails, there's no point building previews.
  return new Map([["main", mainSha], ...branches])
}

async function restoreSite(temp: string, site: string, basePath: string) {
  try {
    const runId = lastDeployedRun()
    if (!runId) return undefined
    run("gh", ["run", "download", runId, "--name", "github-pages", "--dir", temp])
    await mkdir(site)
    run("tar", ["-xf", join(temp, "artifact.tar"), "-C", site])
    return await readManifest(site, basePath)
  } catch (error) {
    console.warn("Could not restore the last deployed Pages artifact:", error)
  } finally {
    await rm(join(temp, "artifact.tar"), { force: true })
  }
}

function lastDeployedRun() {
  const repository = process.env.GITHUB_REPOSITORY
  if (!repository) throw new Error("GITHUB_REPOSITORY is required to restore the Pages artifact")
  const endpoint = `repos/${repository}/deployments`
  const server = process.env.GITHUB_SERVER_URL || "https://github.com"
  const runPrefix = `${server}/${repository}/actions/runs/`
  // Match deploy-pages.yml's retention window, with room for a weekly cleanup.
  const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000
  for (let page = 1; ; page++) {
    const deployments = run("gh", [
      "api",
      `${endpoint}?environment=github-pages&per_page=30&page=${page}`,
      "--jq",
      ".[] | [.id, .created_at] | @tsv",
    ])
    if (!deployments) return undefined
    for (const deployment of deployments.split("\n")) {
      const [id, createdAt] = deployment.split("\t")
      if (!id || !createdAt || Date.parse(createdAt) < cutoff) return undefined
      const url = run("gh", [
        "api",
        `${endpoint}/${id}/statuses?per_page=100`,
        "--jq",
        'first(.[] | select(.state == "success")) | .log_url',
      ])
      if (!url) continue
      // The environment status links to the deploy job in the run that uploaded the artifact.
      if (url.startsWith(runPrefix))
        return /^(\d+)\/job\/\d+$/.exec(url.slice(runPrefix.length))?.[1]
      return undefined
    }
  }
}

async function readManifest(site: string, basePath: string) {
  const value: unknown = await Bun.file(join(site, manifestFile)).json()
  if (
    typeof value !== "object" ||
    !value ||
    !("version" in value) ||
    value.version !== manifestVersion ||
    !("basePath" in value) ||
    value.basePath !== basePath ||
    !("branches" in value) ||
    !Array.isArray(value.branches)
  )
    return undefined

  const branches = new Map<string, BranchBuild>()
  for (const entry of value.branches) {
    const pair: unknown = entry
    if (!Array.isArray(pair) || pair.length !== 2) return undefined
    const [name, build]: unknown[] = pair
    if (
      typeof name !== "string" ||
      !name ||
      branches.has(name) ||
      typeof build !== "object" ||
      !build ||
      !("sha" in build) ||
      typeof build.sha !== "string" ||
      !shaPattern.test(build.sha) ||
      !("status" in build) ||
      (build.status !== "built" && build.status !== "failed")
    )
      return undefined
    branches.set(name, { sha: build.sha, status: build.status })
    if (
      build.status === "built" &&
      !(await lstat(join(site, name === "main" ? "" : previewPath(name), "index.html"))).isFile()
    )
      return undefined
  }
  if (
    branches.get("main")?.status !== "built" ||
    !(await lstat(join(site, "previews", "index.html"))).isFile()
  )
    return undefined
  return branches
}

async function buildBranch({
  origin,
  name,
  sha,
  basePath,
  temp,
  output,
}: {
  origin: string
  name: string
  sha: string
  basePath: string
  temp: string
  output: string
}) {
  console.info(`Building ${JSON.stringify(name)} at ${sha}`)
  const checkout = await mkdtemp(join(temp, "checkout-"))
  try {
    run("git", ["-C", checkout, "init", "--quiet"])
    run("git", ["-C", checkout, "fetch", "--no-tags", "--depth=1", origin, sha])
    run("git", ["-C", checkout, "checkout", "--quiet", "--detach", sha])

    // Branch code gets only its checkout and public build settings, not the runner's
    // environment, GitHub token, workflow files, or restored artifact.
    const marker = crypto.randomUUID()
    console.info(`::stop-commands::${marker}`)
    try {
      run(
        "docker",
        [
          "run",
          "--rm",
          "--init",
          "--cap-drop=ALL",
          "--security-opt=no-new-privileges",
          "--user",
          `${geteuid?.()}:${getegid?.()}`,
          "--volume",
          `${checkout}:/checkout`,
          "--volume",
          `${process.execPath}:/usr/local/bin/bun:ro`,
          "--workdir",
          "/checkout",
          "--env",
          "HOME=/tmp",
          "--env",
          `PAGES_BASE_PATH=${basePath}`,
          "--env",
          `PAGES_BRANCH_PREVIEWS=${name === "main" ? "1" : "0"}`,
          "--env",
          "PUBLIC_SYNC_HOST",
          "node:24-bookworm-slim",
          "sh",
          "-ec",
          "bun install --frozen-lockfile && bun run build:pages",
        ],
        "inherit",
      )
    } finally {
      console.info(`::${marker}::`)
    }

    const pages = join(checkout, ".pages")
    if (
      !(await lstat(pages)).isDirectory() ||
      !(await lstat(join(pages, "index.html"))).isFile() ||
      (await readdir(pages, { recursive: true, withFileTypes: true })).some(
        (entry) => !entry.isDirectory() && !entry.isFile(),
      )
    )
      throw new Error("Expected a .pages directory containing an index and only regular files")
    if (
      name === "main" &&
      (existsSync(join(pages, "previews")) || existsSync(join(pages, manifestFile)))
    ) {
      throw new Error("Main site uses a path reserved for preview assembly")
    }
    await rename(pages, output)
  } finally {
    await rm(checkout, { recursive: true, force: true }).catch((error: unknown) => {
      console.warn("Could not clean up the isolated checkout:", error)
    })
  }
}

async function writePreviewsIndex(
  site: string,
  basePath: string,
  previews: readonly (readonly [branch: string, path: string])[],
) {
  const links = previews
    .map(
      ([name, path]) =>
        `        <li><a href="${escapeHtml(basePath + path)}"><span>${escapeHtml(name)}</span></a></li>`,
    )
    .join("\n")
  await mkdir(join(site, "previews"), { recursive: true })
  await writeFile(
    join(site, "previews", "index.html"),
    renderPagesIndex({
      title: "Branch previews",
      navigation: [[basePath, "Experiments"]],
      links,
      fontPath: "../",
    }),
  )
}

function run(command: string, args: string[], stdout: "pipe" | "inherit" = "pipe") {
  // Keep the build's stdout and stderr between the workflow command markers.
  const result = Bun.spawnSync([command, ...args], {
    stdout,
    stderr: stdout === "inherit" ? 1 : "inherit",
  })
  if (!result.success) throw new Error(`${command} failed with exit code ${result.exitCode}`)
  return result.stdout?.toString().trim() ?? ""
}

await main()
