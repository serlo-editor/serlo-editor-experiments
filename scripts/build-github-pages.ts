import { spawn } from "node:child_process"
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"

import { escapeHtml, getPagesBasePath, renderPagesIndex } from "./pages-index"

const bunCommand = process.platform === "win32" ? "bun.exe" : "bun"
const repoRoot = resolve(import.meta.dirname, "..")
const sourceDir = join(repoRoot, "src")
const outputDir = join(repoRoot, ".pages")

interface PackageJson {
  scripts?: Record<string, string>
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}

interface Experiment {
  dir: string
  name: string
}

async function main() {
  const basePath = getPagesBasePath()
  const experiments = await findBuildableProjects()

  await rm(outputDir, { force: true, recursive: true })
  await mkdir(outputDir, { recursive: true })

  const pages: Experiment[] = []
  for (const experiment of experiments) {
    if (await buildExperiment(experiment, basePath)) pages.push(experiment)
  }

  await writeIndex(pages, basePath)
}

async function findBuildableProjects() {
  const entries = await readdir(sourceDir, { withFileTypes: true })
  const experiments = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory())
      .map(async (entry) => {
        const dir = join(sourceDir, entry.name)
        const packageJson = JSON.parse(
          await readFile(join(dir, "package.json"), "utf8"),
        ) as PackageJson

        if (!packageJson.scripts?.build) return undefined

        return {
          dir,
          name: entry.name,
          isVite: Boolean(packageJson.dependencies?.vite || packageJson.devDependencies?.vite),
        }
      }),
  )

  return experiments
    .filter((experiment) => experiment !== undefined)
    .sort((left, right) => left.name.localeCompare(right.name))
}

async function buildExperiment(
  { dir, name, isVite }: Experiment & { isVite: boolean },
  basePath: string,
) {
  console.log(`Building ${name}`)
  const args = ["run", "build", ...(isVite ? ["--base", `${basePath}${name}/`] : [])]
  await new Promise<void>((resolvePromise, rejectPromise) => {
    const child = spawn(bunCommand, args, { cwd: dir, stdio: "inherit" })

    child.on("error", rejectPromise)
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise()
        return
      }

      rejectPromise(new Error(`${bunCommand} ${args.join(" ")} failed with exit code ${code}`))
    })
  })
  try {
    await cp(join(dir, "dist"), join(outputDir, name), { recursive: true })
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false
    throw error
  }
}

async function writeIndex(experiments: Experiment[], basePath: string) {
  const links = experiments
    .filter(({ name }) => name !== "current")
    .reverse()
    .map(({ name }) => experimentLink(name, basePath))
    .join("\n")

  for (const file of [
    "inclusive-sans-latin-400-normal.woff2",
    "inclusive-sans-latin-700-normal.woff2",
  ]) {
    await cp(
      Bun.resolveSync(`@fontsource/inclusive-sans/files/${file}`, repoRoot),
      join(outputDir, file),
    )
  }
  await cp(
    Bun.resolveSync("@fontsource/inclusive-sans/LICENSE", repoRoot),
    join(outputDir, "inclusive-sans-LICENSE.txt"),
  )

  const navigation: [string, string][] = [[`${basePath}current/gallery/`, "Open gallery"]]
  if (process.env.PAGES_BRANCH_PREVIEWS === "1") {
    navigation.push([`${basePath}previews/`, "Branch previews"])
  }
  await writeFile(
    join(outputDir, "index.html"),
    renderPagesIndex({ title: "Experiments", navigation, links }),
  )
}

function experimentLink(name: string, basePath: string) {
  const date = /^(\d{4}-\d{2}-\d{2})-/.exec(name)?.[1]
  const title = date ? name.slice(date.length + 1).replaceAll("-", " ") : name
  return `      <li>
        <a href="${basePath}${encodeURIComponent(name)}/">
          ${date ? `<time datetime="${date}">${date}</time>` : ""}
          <span class="experiment-name">${escapeHtml(title)}</span>
        </a>
      </li>`
}

void main()
