import { test } from "bun:test"

export function testStory(
  storyId: string,
  name: string,
  run: (view: Bun.WebView) => Promise<void>,
) {
  // Allow both the story and its async content to report their own wait failures.
  test(name, { timeout: 15_000 }, async () => {
    await using view = new Bun.WebView({
      backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
      headless: true,
    })
    await view.navigate(`http://localhost:3000/?story=${encodeURIComponent(storyId)}`)
    await waitFor(view, "document.querySelector('[data-story-content]')?.hasChildNodes()")
    await run(view)
  })
}

export function hasElement(view: Bun.WebView, selector: string) {
  return view.evaluate<boolean>(`document.querySelector(${JSON.stringify(selector)}) !== null`)
}

export function waitForText(view: Bun.WebView, selector: string, text: string) {
  return waitFor(
    view,
    `document.querySelector(${JSON.stringify(selector)})?.textContent.includes(${JSON.stringify(text)})`,
  )
}

async function waitFor(view: Bun.WebView, condition: string) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await view.evaluate<boolean | undefined>(condition)) return
    await Bun.sleep(100)
  }
  throw new Error(`Timed out waiting for ${condition} at ${view.url}`)
}
