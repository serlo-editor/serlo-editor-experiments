import { resolve } from "node:path"

import type { BunPlugin } from "bun"

export const storyRegistryPlugin: BunPlugin = {
  name: "story-registry",
  setup(build) {
    build.onResolve({ filter: /^virtual:story-registry$/ }, () => ({
      path: "virtual:story-registry",
      namespace: "story-registry",
    }))
    build.onLoad({ filter: /.*/, namespace: "story-registry" }, async () => {
      const files = await Array.fromAsync(new Bun.Glob("gallery/**/*.stories.tsx").scan("."))
      files.sort()

      const imports = files.map(
        (file, index) => `import * as story${index} from ${JSON.stringify(resolve(file))}\n`,
      )
      const entries = files.map(
        (file, index) =>
          `  { file: ${JSON.stringify(file.slice("gallery/".length))}, exports: story${index} },`,
      )

      return {
        contents: `${imports.join("")}\nexport const modules: { file: string; exports: Record<string, unknown> }[] = [\n${entries.join("\n")}\n]\n`,
        loader: "ts",
      }
    })
  },
}
