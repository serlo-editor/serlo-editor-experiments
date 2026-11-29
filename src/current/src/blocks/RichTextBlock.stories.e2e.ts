import { expect, test } from "bun:test"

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
