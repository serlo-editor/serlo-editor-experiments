import { spawn } from "node:child_process"
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"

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
  const basePath = getBasePath()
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
    .map(
      ({ name }) =>
        `      <li><a href="${basePath}${encodeURIComponent(name)}/">${escapeHtml(name)}</a></li>`,
    )
    .join("\n")

  await writeFile(
    join(outputDir, "index.html"),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Serlo Editor experiments</title>
    <style>
      :root {
        --color-accent: #4f5dbb;
        --color-accent-subtle: #f2f3fc;
        --color-link: #0076b9;
        --color-text: #171717;
        --color-border: #d4d4d4;
        --color-surface-subtle: #f8f8f8;
        --color-focus: #4f5dbb;
        font-family: Karla, sans-serif;
        color: var(--color-text);
        background: white;
      }

      body { margin: 0; }
      main { max-width: 48rem; margin: 0 auto; padding: 48px 24px; }
      header { padding: 24px; border-radius: 12px; background: var(--color-accent-subtle); }
      h1 { margin: 0 0 20px; font-size: 2rem; line-height: 1.25; }
      header a {
        display: inline-block;
        padding: 12px 20px;
        border-radius: 8px;
        background: var(--color-accent);
        color: white;
        font-weight: 700;
        line-height: 1.4;
        text-decoration: none;
      }
      h2 { margin: 40px 0 16px; font-size: 1.5rem; line-height: 1.3; }
      ul { margin: 0; padding: 0; list-style: none; }
      li { border-bottom: 1px solid var(--color-border); }
      li:first-child { border-top: 1px solid var(--color-border); }
      li a {
        display: block;
        padding: 12px 8px;
        border-radius: 8px;
        color: var(--color-link);
        line-height: 1.4;
        overflow-wrap: anywhere;
      }
      li a:hover { background: var(--color-surface-subtle); }
      header a:hover { text-decoration: underline; }
      a:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }

      @media (max-width: 600px) {
        main { padding: 32px 16px; }
      }
    </style>
  </head>
  <body>
    <main>
      <header>
        <h1>Serlo Editor: Gallery</h1>
        <a href="${basePath}current/gallery/">Open gallery <span aria-hidden="true">→</span></a>
      </header>
      <h2>Experiments</h2>
      <ul>
${links}
      </ul>
    </main>
  </body>
</html>
`,
  )
}

function getBasePath() {
  const configuredBasePath = process.env.PAGES_BASE_PATH
  if (configuredBasePath) {
    return `/${configuredBasePath.replace(/^\/+|\/+$/g, "")}/`
  }

  const repositoryName = process.env.GITHUB_REPOSITORY?.split("/")[1]
  return repositoryName ? `/${repositoryName}/` : "/"
}

function escapeHtml(value: string) {
  const entities: Record<string, string> = {
    '"': "&quot;",
    "&": "&amp;",
    "'": "&#39;",
    "<": "&lt;",
    ">": "&gt;",
  }
  return value.replace(/[&<>"']/g, (character) => entities[character] ?? character)
}

void main()
