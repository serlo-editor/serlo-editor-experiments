import { afterAll, beforeAll, expect, test } from "bun:test"
import { connect } from "node:net"

let server: Bun.Subprocess | undefined

beforeAll(async () => {
  const portTaken = await new Promise<boolean>((resolve) => {
    const socket = connect(3000, "127.0.0.1")
    socket.once("connect", () => {
      socket.end()
      resolve(true)
    })
    socket.once("error", () => resolve(false))
  })
  if (portTaken) return

  server = Bun.spawn(["bun", "run", "gallery"], {
    cwd: import.meta.dir + "/../..",
    stdout: "ignore",
    stderr: "inherit",
  })
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch("http://localhost:3000/")).ok) return
    } catch {
      // Wait for Bun's gallery server.
    }
    await Bun.sleep(100)
  }
  throw new Error("Gallery server did not start")
})

afterAll(() => server?.kill())

test("authoring is editable; learner renders same content without editing controls", async () => {
  await using view = new Bun.WebView({
    backend: "chrome",
    headless: true,
    argv: ["--no-sandbox", "--disable-dev-shm-usage"],
  })
  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Authoring")
  expect(await view.evaluate(() => document.querySelector(".ProseMirror")?.textContent)).toContain(
    "Write formatted learning content.",
  )
  expect(await view.evaluate(() => document.querySelector('[role="toolbar"]') !== null)).toBe(true)

  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Learner")
  expect(await view.evaluate(() => document.querySelector("main")?.textContent)).toContain(
    "Write formatted learning content.",
  )
  expect(await view.evaluate(() => document.querySelector("[contenteditable]") === null)).toBe(true)
  expect(await view.evaluate(() => document.querySelector('[role="toolbar"]') === null)).toBe(true)
})
