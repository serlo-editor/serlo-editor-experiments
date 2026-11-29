import { watch } from "node:fs"
import { basename } from "node:path"

import { storyRegistryPlugin } from "./story-registry"

let assets = new Map<string, Blob>()
let version = 0

async function build() {
  const result = await Bun.build({
    entrypoints: ["./gallery/index.html"],
    target: "browser",
    outdir: "./gallery/dist",
    plugins: [storyRegistryPlugin],
  })
  if (!result.success) {
    for (const log of result.logs) console.error(log)
    return
  }

  assets = new Map(result.outputs.map((output) => [`/${basename(output.path)}`, output]))
  version++
  console.log(`Playground built (version ${version})`)
}

await build()

const server = Bun.serve({
  port: 3000,
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (path === "/__version") return new Response(String(version))
    const asset = assets.get(path === "/" ? "/index.html" : path)
    if (!asset) return new Response("Not found", { status: 404 })

    if (path === "/") {
      const html = await asset.text()
      const reload = `<script>
        let version = ${version};
        setInterval(async () => {
          try {
            const response = await fetch('/__version');
            if (response.ok && await response.text() !== String(version)) location.reload();
          } catch {}
        }, 1000);
      </script>`
      return new Response(html.replace("</body>", `${reload}</body>`), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
      })
    }
    return new Response(asset, { headers: { "Cache-Control": "no-store" } })
  },
})

let timer: ReturnType<typeof setTimeout> | undefined
const watchers = ["./gallery", "./src"].map((directory) =>
  watch(directory, { recursive: true }, (_event, filename) => {
    if (directory === "./gallery" && (filename === "dist" || filename?.startsWith("dist/"))) {
      return
    }
    clearTimeout(timer)
    timer = setTimeout(() => void build(), 100)
  }),
)

console.log(`Playground ready at ${server.url}`)
process.on("SIGTERM", () => {
  watchers.forEach((watcher) => watcher.close())
  server.stop()
})
