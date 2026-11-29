import { storyRegistryPlugin } from "./story-registry"

const result = await Bun.build({
  entrypoints: ["./gallery/index.html"],
  target: "browser",
  outdir: "./dist/gallery",
  minify: true,
  plugins: [storyRegistryPlugin],
})

for (const log of result.logs) console.error(log)
if (!result.success) process.exitCode = 1
