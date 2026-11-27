import { afterAll, beforeAll, expect, test } from "bun:test"

let server: ReturnType<typeof Bun.serve>

beforeAll(async () => {
  const build = Bun.spawn(["bun", "run", "playground:build"], {
    cwd: new URL("../../", import.meta.url).pathname,
    stdout: "pipe",
    stderr: "pipe",
  })
  if ((await build.exited) !== 0) {
    throw new Error(`Playground build failed: ${await new Response(build.stderr).text()}`)
  }

  const directory = new URL("../../dist/playground/", import.meta.url)
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: Number(Bun.env.PLAYGROUND_TEST_PORT ?? 3000),
    async fetch(request) {
      const path = new URL(request.url).pathname
      const file = Bun.file(new URL(path === "/" ? "index.html" : path.slice(1), directory))
      return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 })
    },
  })
  // Readiness check, not a fixed startup delay.
  const response = await fetch(server.url)
  if (!response.ok) throw new Error("Playground server did not start")
})

afterAll(() => server?.stop())

function storyUrl(name: string, preview = false) {
  const url = new URL(server.url)
  url.searchParams.set("story", `components/multiple-choice/${name}`)
  if (preview) url.searchParams.set("preview", "true")
  return url.href
}

test("answer story works in standalone preview", async () => {
  await using view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
  })
  await view.navigate(storyUrl("Answer", true))
  await view.click('input[type="checkbox"]', { timeout: 5000 })
  expect(
    await view.evaluate<boolean>('document.querySelector("input[type=checkbox]").checked'),
  ).toBe(true)
  expect(await view.evaluate<null>('document.querySelector(".playground-sidebar")')).toBeNull()
})

test("navigation, search and reset", async () => {
  await using view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
  })
  await view.navigate(storyUrl("Answer"))
  await view.click('input[type="checkbox"]', { timeout: 5000 })
  await view.click("button")
  expect(
    await view.evaluate<boolean>('document.querySelector("input[type=checkbox]").checked'),
  ).toBe(false)
  await view.click(".playground-navigation > summary")
  await view.click('input[aria-label="Search stories"]')
  await view.type("IncorrectFeedback")
  expect(await view.evaluate<number>('document.querySelectorAll("nav a").length')).toBe(1)
  expect(await view.evaluate<string>('document.querySelector("nav a").getAttribute("href")')).toBe(
    "?story=components%2Fmultiple-choice%2FIncorrectFeedback",
  )
  await view.click("nav a")
  await view.navigate(storyUrl("IncorrectFeedback"))
  await view.click('main [role="status"]', { timeout: 5000 })
  expect(await view.evaluate<string>('document.querySelector("[role=status]").textContent')).toBe(
    "Try again.",
  )
})

test("unknown story and rendering errors stay visible", async () => {
  await using view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
  })
  await view.navigate(new URL("?story=missing", server.url).href)
  expect(await view.evaluate<string>('document.querySelector("[role=alert]").textContent')).toBe(
    "Unknown story: missing",
  )
  await view.navigate(new URL("?story=examples/rendering/RenderingError", server.url).href)
  expect(
    await view.evaluate<string>('document.querySelector("[role=alert]").textContent'),
  ).toContain("Example rendering error")
  expect(await view.evaluate<boolean>('document.querySelector("nav") !== null')).toBe(true)
})
