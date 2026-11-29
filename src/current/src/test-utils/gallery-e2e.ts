export function createE2EView() {
  return new Bun.WebView({
    backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
    headless: true,
  })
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
