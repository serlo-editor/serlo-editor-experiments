import { basename, join, relative, resolve } from "node:path"

const packageDir = resolve(import.meta.dirname, "..")
export const repoDir = resolve(packageDir, "../..")
const packagePath = relative(repoDir, packageDir)

export const reviewPathspecs = [packagePath, "docs", "AGENTS.md", "README.md"]
export const clusters = [
  "Core",
  "Blocks",
  "Production CSS",
  "Configuration",
  "Tests",
  "E2E-Tests",
  "Test support",
  "Tooling",
  "Stories",
  "Non-prod CSS",
  "Documentation",
  "Other",
] as const
export type Cluster = (typeof clusters)[number]

export function includedPath(path: string): boolean {
  return (
    path.startsWith(`${packagePath}/`) ||
    path === "AGENTS.md" ||
    path === "README.md" ||
    (path.startsWith("docs/") && path.endsWith(".md"))
  )
}

export function classify(path: string): Cluster {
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

export function splitNull(bytes: Uint8Array): string[] {
  return new TextDecoder().decode(bytes).split("\0").filter(Boolean)
}
