import { afterAll, beforeAll, expect, test } from "bun:test"
import { rm } from "node:fs/promises"

async function waitForHeading(view: Bun.WebView, heading: string) {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if (
        (await view.evaluate(() => document.querySelector("main header h2")?.textContent)) ===
        heading
      )
        return
    } catch {
      // A reload may briefly interrupt evaluation.
    }
    await Bun.sleep(100)
  }
  throw new Error(`Gallery did not show ${heading}`)
}

let server: Bun.Subprocess

beforeAll(async () => {
  server = Bun.spawn(["bun", "run", "playground"], {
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
  expect(await view.evaluate(() => document.querySelector("main header h2")?.textContent)).toBe(
    "SingleChoice",
  )

  await view.click("fieldset label:first-child")
  expect(
    await view.evaluate(() => document.querySelector<HTMLInputElement>("input:checked")?.value),
  ).toBe("Karotte")

  await view.click("main header button")
  expect(await view.evaluate(() => document.querySelector("input:checked") === null)).toBe(true)

  await view.navigate("http://localhost:3000/?story=components/choice/SingleChoice&preview=true")
  expect(await view.evaluate(() => document.querySelector("aside") === null)).toBe(true)
  expect(await view.evaluate(() => document.querySelector("fieldset p")?.textContent)).toBe(
    "Welches Gemüse wächst unter der Erde?",
  )
})

test("added and deleted stories update gallery without restarting server", async () => {
  const storyFile = import.meta.dir + "/../src/live-addition.stories.tsx"
  await using view = new Bun.WebView({
    backend: "chrome",
    headless: true,
    argv: ["--no-sandbox", "--disable-dev-shm-usage"],
  })
  await view.navigate("http://localhost:3000/")

  try {
    await Bun.write(storyFile, "export const LiveAddition = () => <p>New story</p>\n")
    await view.navigate("http://localhost:3000/?story=live-addition/LiveAddition")
    await waitForHeading(view, "LiveAddition")
    expect(await view.evaluate(() => document.querySelector("main")?.textContent)).toContain(
      "New story",
    )

    await rm(storyFile)
    await waitForHeading(view, "Story not found")
    expect(
      await view.evaluate(() => document.querySelector('a[href*="LiveAddition"]') === null),
    ).toBe(true)
  } finally {
    await rm(storyFile, { force: true })
  }
})
