import { storyRegistryPlugin } from "./story-registry"

/** Splitting keeps dynamic imports, such as mathjs, out of the initial download. */
export async function buildGallery({ outdir = "./dist/gallery", minify = false } = {}) {
  const result = await Bun.build({
    entrypoints: ["./gallery/index.html"],
    target: "browser",
    outdir,
    minify,
    splitting: true,
    plugins: [storyRegistryPlugin],
  })
  for (const log of result.logs) console.error(log)
  if (!result.success) return

  // Bun 1.3.12 links an arbitrary chunk instead of the entry when splitting an HTML entrypoint.
  const entries = result.outputs.filter(({ kind }) => kind === "entry-point")
  const script = entries.find(({ path }) => path.endsWith(".js"))
  const page = entries.find(({ path }) => path.endsWith(".html"))
  if (!script || !page) throw new Error("Missing gallery entry point.")
  const html = await Bun.file(page.path).text()
  const name = script.path.slice(script.path.lastIndexOf("/") + 1)
  await Bun.write(page.path, html.replace(/src="[^"]+\.js"/, `src="./${name}"`))

  return result.outputs.map(({ path }) => path)
}
