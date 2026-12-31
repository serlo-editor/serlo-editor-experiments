import { expect, test } from "bun:test"

import type { EditorMode } from "@editor/editor"

type ElementRect = Omit<DOMRectReadOnly, "toJSON">

export function testStory(
  storyId: string,
  name: string,
  run: (view: Bun.WebView) => Promise<void>,
) {
  // Allow both the story and its async content to report their own wait failures.
  test(`[${storyId}] ${name}`, { timeout: 15_000 }, async () => {
    await using view = new Bun.WebView({
      backend: { type: "chrome", argv: ["--no-sandbox", "--disable-dev-shm-usage"] },
      headless: true,
    })
    await view.navigate(`http://localhost:3000/?story=${encodeURIComponent(storyId)}`)
    await waitFor(view, "document.querySelector('[data-story-content]')?.hasChildNodes()")
    await run(view)
  })
}

export async function clickInView(view: Bun.WebView, selector: string) {
  // Editors handle selection changes a frame late and then scroll to the cursor, moving the target.
  await view.evaluate(
    "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
  )
  // WebView also clicks disabled buttons, such as the toolbar while its editor mounts.
  await waitFor(view, `${query(selector)}?.matches(":not(:disabled)")`)
  await view.scrollTo(selector, { timeout: 3000 })
  await view.click(selector, { timeout: 3000 })
}

export async function replaceText(view: Bun.WebView, selector: string, text: string) {
  await clickInView(view, selector)
  // Bun's Chrome backend does not perform native Select All for Ctrl+A.
  await view.press("Home")
  await view.press("End", { modifiers: ["Shift"] })
  await view.type(text)
}

export async function switchMode(view: Bun.WebView, mode: EditorMode) {
  // Native select popups are not part of the page, so set the value directly.
  await view.evaluate(`(() => {
    const select = ${query("select[data-story-mode]")}
    select.focus()
    select.value = ${JSON.stringify(mode)}
    select.dispatchEvent(new Event("change", { bubbles: true }))
  })()`)
}

export function waitForText(view: Bun.WebView, selector: string, text: string) {
  return waitFor(view, `${query(selector)}?.textContent.includes(${JSON.stringify(text)})`)
}

export async function expectElement(view: Bun.WebView, selector: string) {
  expect(await hasElement(view, selector), `Expected an element matching ${selector}`).toBe(true)
}

export async function expectNoElement(view: Bun.WebView, selector: string) {
  expect(await hasElement(view, selector), `Expected no element matching ${selector}`).toBe(false)
}

export function getRect(view: Bun.WebView, selector: string) {
  return view.evaluate<ElementRect>(`${query(selector)}.getBoundingClientRect().toJSON()`)
}

export async function setWidth(view: Bun.WebView, selector: string, width: number) {
  await view.evaluate(`${query(selector)}.style.width = ${JSON.stringify(`${width}px`)}`)
}

export function isBelow(view: Bun.WebView, selector: string, reference: string) {
  return view.evaluate<boolean>(
    `${query(selector)}.getBoundingClientRect().top >= ${query(reference)}.getBoundingClientRect().bottom`,
  )
}

export function getStyle(view: Bun.WebView, selector: string, property: string) {
  return view.evaluate<string>(
    `getComputedStyle(${query(selector)}).getPropertyValue(${JSON.stringify(property)})`,
  )
}

function hasElement(view: Bun.WebView, selector: string) {
  return view.evaluate<boolean>(`${query(selector)} !== null`)
}

function query(selector: string) {
  return `document.querySelector(${JSON.stringify(selector)})`
}

export async function waitFor(view: Bun.WebView, condition: string) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await view.evaluate<boolean | undefined>(condition)) return
    await Bun.sleep(100)
  }
  throw new Error(`Timed out waiting for ${condition} at ${view.url}`)
}
