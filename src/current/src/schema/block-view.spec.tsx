import { describe, expect, test } from "bun:test"

import { FlatDocumentStore } from "@editor/store"
import { useTestDom } from "@editor/test-utils/dom"
import { useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"

import { array, string, block, BlockView, openRoot } from "./index.ts"

describe("BlockView", () => {
  useTestDom()

  test("keeps renderer state on edits and resets it for a replacement block", () => {
    const text = block({
      type: "text",
      fields: { text: string() },
      render: function TextView({ value }) {
        const [initial] = useState(value.text.get())
        return (
          <p>
            {initial} → {value.text.get()}
          </p>
        )
      },
    })
    const store = new FlatDocumentStore()
    const blocks = openRoot(store, array(text), [text.createSnapshot({ text: "First" })])
    const host = document.createElement("div")
    const root = createRoot(host)
    const render = () => flushSync(() => root.render(<BlockView value={blocks.children()[0]!} />))

    try {
      render()
      blocks.children()[0]!.text.set("Edited")
      render()
      expect(host.textContent).toBe("First → Edited")

      blocks.remove(0)
      blocks.insert(0, text.createSnapshot({ text: "New" }))
      render()
      expect(host.textContent).toBe("New → New")
    } finally {
      root.unmount()
      store.dispose()
    }
  })
})
