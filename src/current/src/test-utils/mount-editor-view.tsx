import { type Editor, SerloEditor } from "@editor/editor"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

export function mountEditorView(editor: Editor) {
  const host = document.createElement("div")
  document.body.append(host)
  const root = createRoot(host)
  flushSync(() => root.render(<SerloEditor editor={editor} />))

  function control<E extends HTMLElement>(selector: string) {
    const element = host.querySelector<E>(selector)
    if (!element) throw new Error(`Missing ${selector}`)
    return element
  }

  return {
    host,
    control,
    click(selector: string) {
      flushSync(() => control(selector).click())
    },
    clickButton(text: string) {
      const button = [...host.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === text,
      )
      if (!button) throw new Error(`Missing button: ${text}`)
      flushSync(() => button.click())
    },
    [Symbol.dispose]() {
      root.unmount()
      host.remove()
      editor.dispose()
    },
  }
}
