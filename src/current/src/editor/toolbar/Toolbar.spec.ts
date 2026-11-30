import { expect, test } from "bun:test"

import { createToolbarController, type ToolbarGroup } from "./Toolbar.tsx"

const left: ToolbarGroup = { id: "format", side: "left", items: [{ id: "bold", element: "Bold" }] }
const right: ToolbarGroup = {
  id: "exercise",
  side: "right",
  items: [{ id: "hint", element: "Hint" }],
}

test("replaces same unit without removing independent contributions or accepting stale deactivation", () => {
  const toolbar = createToolbarController()
  toolbar.activate("rich-text", "A", [left])
  toolbar.activate("exercise", "E", [right])
  toolbar.activate("rich-text", "B", [right])
  toolbar.deactivate("rich-text", "A")

  expect([...toolbar.getSnapshot().entries()]).toEqual([
    ["rich-text", { ownerId: "B", groups: [right] }],
    ["exercise", { ownerId: "E", groups: [right] }],
  ])

  toolbar.deactivate("rich-text", "B")
  expect([...toolbar.getSnapshot().keys()]).toEqual(["exercise"])
  toolbar.clear()
  expect(toolbar.getSnapshot().size).toBe(0)
})

test("publishes immutable snapshots only for effective changes", () => {
  const toolbar = createToolbarController()
  const initial = toolbar.getSnapshot()
  let changes = 0
  const unsubscribe = toolbar.subscribe(() => changes++)

  toolbar.deactivate("text", "A")
  toolbar.activate("text", "A", [left])
  const active = toolbar.getSnapshot()
  expect(changes).toBe(1)
  expect(active.get("text")).toEqual({ ownerId: "A", groups: [left] })

  toolbar.deactivate("text", "B")
  expect(toolbar.getSnapshot()).toBe(active)
  toolbar.deactivate("text", "A")
  expect(changes).toBe(2)
  expect(active.get("text")).toEqual({ ownerId: "A", groups: [left] })
  expect(toolbar.getSnapshot().size).toBe(0)

  unsubscribe()
  toolbar.activate("text", "A", [left])
  expect(changes).toBe(2)
  expect(initial.size).toBe(0)
})
