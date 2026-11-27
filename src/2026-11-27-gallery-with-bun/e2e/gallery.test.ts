import { afterAll, beforeAll, expect, test } from "bun:test"

let server: Bun.Subprocess

beforeAll(async () => {
  server = Bun.spawn(["bun", "src/index.html", "--port", "3000"], {
    cwd: import.meta.dir + "/..",
    stdout: "ignore",
    stderr: "inherit",
  })
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch("http://localhost:3000/")
      if (response.ok) return
    } catch {
      // Wait for Bun's HTML server to start.
    }
    await Bun.sleep(100)
  }
  throw new Error("Playground server did not start on port 3000")
})

afterAll(() => server?.kill())

test("direct story URL, learner interaction, reset, and standalone preview", async () => {
  await using view = new Bun.WebView({
    backend: "chrome",
    headless: true,
    argv: ["--no-sandbox", "--disable-dev-shm-usage"],
  })
  await view.navigate("http://localhost:3000/?story=components/choice/SingleChoice")
  expect(await view.evaluate(() => document.querySelector(".main-header h2")?.textContent)).toBe(
    "SingleChoice",
  )

  await view.click(".answer:first-child")
  expect(
    await view.evaluate(() => document.querySelector<HTMLInputElement>("input:checked")?.value),
  ).toBe("Karotte")

  await view.click(".header-actions button")
  expect(await view.evaluate(() => document.querySelector("input:checked") === null)).toBe(true)

  await view.navigate("http://localhost:3000/?story=components/choice/SingleChoice&preview=true")
  expect(await view.evaluate(() => document.querySelector(".sidebar") === null)).toBe(true)
  expect(await view.evaluate(() => document.querySelector(".exercise-prompt")?.textContent)).toBe(
    "Welches Gemüse wächst unter der Erde?",
  )
})
