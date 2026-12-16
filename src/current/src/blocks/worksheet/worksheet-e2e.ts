import { expect } from "bun:test"

export async function insertElement(view: Bun.WebView, trigger: string, label: string) {
  // Leave room under the anchor for the entire picker before opening it.
  await view.scrollTo(trigger, { block: "start", timeout: 3000 })
  await view.click(trigger, { timeout: 3000 })
  const options = '[aria-label="Element auswählen"]:popover-open > button'
  const index = await view.evaluate<number>(
    `Array.from(document.querySelectorAll(${JSON.stringify(options)})).findIndex(button => button.textContent.trim() === ${JSON.stringify(label)})`,
  )
  expect(index, `Expected a picker option named ${label}`).toBeGreaterThanOrEqual(0)
  await view.click(`${options}:nth-child(${index + 1})`, { timeout: 3000 })
}
