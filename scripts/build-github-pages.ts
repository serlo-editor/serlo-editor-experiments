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

  await writeFile(
    join(outputDir, "index.html"),
    `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Serlo Editor experiments</title>
    <style>
      @font-face {
        font-family: "Inclusive Sans";
        src: url("./inclusive-sans-latin-400-normal.woff2") format("woff2");
        font-display: swap;
      }
      @font-face {
        font-family: "Inclusive Sans";
        src: url("./inclusive-sans-latin-700-normal.woff2") format("woff2");
        font-weight: 700;
        font-display: swap;
      }

      :root {
        --color-accent: #5364c8;
        --color-lavender: #f4f4ff;
        --gutter: clamp(1rem, 4vw, 4rem);
        font: 1rem/1.4 "Inclusive Sans", sans-serif;
        color: #202020;
        background: #faf8f7;
      }
      body { margin: 0; }
      a {
        display: flex;
        align-items: center;
        text-decoration: none;
        transition: background-color 150ms, border-color 150ms;
      }
      a:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 3px; }
      header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1rem var(--gutter);
        background: white;
        border-bottom: 1px solid black;
        font-size: 1.1rem;
      }
      header a {
        gap: 0.5rem;
        padding: 0.5rem 1.25rem;
        border-radius: 999px;
        background: #4c60ba;
        color: white;
        font-size: 1rem;
        font-weight: 700;
      }
      header a:hover { background: #3e4f9e; }

      main { max-width: 48rem; margin: auto; padding: clamp(2rem, 4vw, 4rem) var(--gutter); }
      h1 { margin: 0 0 1.5rem; font-size: 1.5rem; }
      ul { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
      li a {
        gap: 1rem;
        padding: 1rem 1.25rem;
        border: 1px solid #e5e5e5;
        border-radius: 0.75rem;
        background: white;
        box-shadow: 0 2px 4px rgb(0 0 0 / 10%);
        color: inherit;
        font-size: 1.125rem;
        overflow-wrap: anywhere;
      }
      li a:hover, li a:focus-visible { background: var(--color-lavender); border-color: var(--color-accent); }
      li a::after {
        content: "";
        flex: none;
        width: 0.45rem;
        height: 0.45rem;
        margin-left: auto;
        border: solid var(--color-accent);
        border-width: 2px 2px 0 0;
        transform: rotate(45deg);
      }
      li span::first-letter { text-transform: uppercase; }
      time {
        flex: 0 0 5.5rem;
        color: #4c60ba;
        font-size: 0.875rem;
      }
      @media (max-width: 36rem) {
        header a { padding-inline: 1rem; font-size: 0.875rem; }
        li a { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; }
        li a::after { grid-area: 1 / 2 / span 2; }
      }
    </style>
  </head>
  <body>
    <header>
      <strong>Serlo Editor</strong>
      <a href="${basePath}current/gallery/">Open gallery <span aria-hidden="true">→</span></a>
    </header>
    <main>
      <h1>Experiments</h1>
      <ul>
${links}
      </ul>
    </main>
  </body>
</html>
`,
  )
}

function experimentLink(name: string, basePath: string) {
  const date = /^(\d{4}-\d{2}-\d{2})-/.exec(name)?.[1]
  const title = date ? name.slice(date.length + 1).replaceAll("-", " ") : name
  return `      <li>
        <a href="${basePath}${encodeURIComponent(name)}/">
          ${date ? `<time datetime="${date}">${date}</time>` : ""}
          <span>${escapeHtml(title)}</span>
        </a>
      </li>`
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
