import { expect, test } from "bun:test"

async function waitForContent(view: Bun.WebView, selector: string, content: string) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const text = await view.evaluate<string | null>(
      `document.querySelector(${JSON.stringify(selector)})?.textContent`,
    )
    if (text?.includes(content)) return text
    await Bun.sleep(100)
  }
  return null
}

test("authoring content is editable; learner content is read-only", async () => {
  const content = "Write formatted learning content."
  await using view = new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    headless: true,
  })
  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Authoring")
  expect(await waitForContent(view, "[contenteditable=true]", content)).toContain(content)
  expect(await view.evaluate("document.querySelector('[role=toolbar]') !== null")).toBe(true)

  await view.navigate("http://localhost:3000/?story=blocks/RichTextBlock/Learner")
  expect(await waitForContent(view, "main", content)).toContain(content)
  expect(await view.evaluate("document.querySelector('[contenteditable]') === null")).toBe(true)
  expect(await view.evaluate("document.querySelector('[role=toolbar]') === null")).toBe(true)
})
