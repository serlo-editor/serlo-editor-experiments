export function createE2EView() {
  return new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    headless: true,
  })
}

export async function navigateToStory(view: Bun.WebView, storyId: string) {
  await view.navigate(`http://localhost:3000/?story=${encodeURIComponent(storyId)}`)
  for (let attempt = 0; attempt < 50; attempt++) {
    if (
      await view.evaluate<boolean>(
        "document.querySelector('[data-story-content]')?.hasChildNodes()",
      )
    ) {
      return
    }
    await Bun.sleep(100)
  }
  throw new Error(`Story did not render: ${storyId}`)
}

export async function waitForContent(view: Bun.WebView, selector: string, content: string) {
  for (let attempt = 0; attempt < 50; attempt++) {
    const text = await view.evaluate<string | null>(
      `document.querySelector(${JSON.stringify(selector)})?.textContent`,
    )
    if (text?.includes(content)) return text
    await Bun.sleep(100)
  }
  return null
}

export function hasElement(view: Bun.WebView, selector: string) {
  return view.evaluate<boolean>(`document.querySelector(${JSON.stringify(selector)}) !== null`)
}
