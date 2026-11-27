import { expect, test } from "bun:test"
import { join } from "node:path"

const root = join(import.meta.dir, "..")

test("stories have stable preview URLs and reset local state", async () => {
  const port = Number(process.env.PORT ?? 3000)
  const server = Bun.spawn(["bun", "run", "playground"], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
    stdout: "inherit",
    stderr: "inherit",
  })
  const url = `http://localhost:${port}/?story=examples/choice/SingleChoiceQuestion`

  try {
    let ready = false
    // A separate Bun server must bind its socket before the browser can navigate.
    for (let attempt = 0; attempt < 100; attempt++) {
      try {
        ready = (await fetch(url)).ok
        if (ready) break
      } catch {
        await Bun.sleep(50)
      }
    }
    expect(ready).toBe(true)

    await using view = new Bun.WebView({
      backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    })
    await view.navigate(url)
    await view.click('input[value="mars"]')
    expect(await view.evaluate("document.querySelector('input[value=\"mars\"]').checked")).toBe(
      true,
    )
    expect(
      await view.evaluate('document.querySelector(".example-feedback").textContent'),
    ).toContain("Phobos")

    await view.click(".actions button")
    expect(await view.evaluate("document.querySelector('input[value=\"mars\"]').checked")).toBe(
      false,
    )

    await view.click("#story-search")
    await view.type("Worksheet")
    expect(await view.evaluate('document.querySelectorAll("nav a").length')).toBe(1)

    await view.navigate(`${url}&preview=true`)
    await view.click('input[value="mars"]')
    expect(await view.evaluate('document.querySelector(".sidebar") === null')).toBe(true)
    expect(await view.evaluate("document.querySelector('input[value=\"mars\"]').checked")).toBe(
      true,
    )
  } finally {
    server.kill()
    await server.exited
  }
}, 20000)
