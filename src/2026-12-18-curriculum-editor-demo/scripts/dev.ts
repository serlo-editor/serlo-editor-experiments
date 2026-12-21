// Bun's HTML dev server does not reliably bind CSS Module imports. Serve the
// same HTML bundle as the static build, rebuilding when the page is reloaded.
let assets = new Map<string, Bun.BuildArtifact>()

const server = Bun.serve({
  port: 3000,
  async fetch(request) {
    const path = new URL(request.url).pathname
    if (path === "/") {
      const { outputs } = await Bun.build({
        entrypoints: ["./src/index.html"],
        publicPath: "./",
        sourcemap: "inline",
        define: {
          "process.env.PUBLIC_SYNC_HOST": JSON.stringify(process.env.PUBLIC_SYNC_HOST ?? ""),
        },
      })
      assets = new Map(outputs.map((asset) => [`/${asset.path.split("/").at(-1)}`, asset]))
    }
    const asset = assets.get(path === "/" ? "/index.html" : path)
    return asset ? new Response(asset) : new Response("Not found", { status: 404 })
  },
})

console.log(`Lehrplaneditor: ${server.url}`)
