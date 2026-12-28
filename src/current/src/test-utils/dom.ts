import { afterAll, afterEach, beforeAll } from "bun:test"

import type { RichTextEditor } from "@editor/rich-text"
import { Window } from "happy-dom"

export function useTestDom() {
  const window = new Window()
  const globals = new Map<string, PropertyDescriptor | undefined>()

  beforeAll(() => {
    for (const key of [
      "window",
      "document",
      "navigator",
      "Node",
      "HTMLElement",
      "HTMLImageElement",
      "MutationObserver",
      "getComputedStyle",
      "requestAnimationFrame",
      "cancelAnimationFrame",
    ]) {
      globals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
      Object.defineProperty(globalThis, key, {
        configurable: true,
        writable: true,
        value: Reflect.get(window, key),
      })
    }
  })

  afterEach(() => document.body.replaceChildren())

  afterAll(async () => {
    await window.happyDOM.close()
    for (const [key, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else Reflect.deleteProperty(globalThis, key)
    }
  })
}

export function mountEditor(editor: RichTextEditor) {
  const host = document.createElement("div")
  document.body.append(host)
  editor.mount(host)
  return editor
}
