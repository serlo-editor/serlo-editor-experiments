import { expect, test } from "bun:test"

import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate } from "y-protocols/awareness"
import * as Y from "yjs"

import { createEditorSpecificAwareness } from "./editor-awareness.ts"

// Presence transport is shared; only cursor reads/writes are scoped to an editor.
test("scopes local cursor updates without erasing other presence", () => {
  const doc = new Y.Doc()
  const awareness = new Awareness(doc)
  try {
    const firstId = "worksheet:content:root:rich-text:first"
    const secondId = "worksheet:answers:root:rich-text:first"
    const first = createEditorSpecificAwareness(firstId, awareness)
    const second = createEditorSpecificAwareness(secondId, awareness)
    awareness.setLocalStateField("user", { name: "Local" })

    expect(first.clientID).toBe(awareness.clientID)
    expect(first.getLocalState()).toBeNull()

    first.setLocalStateField("cursor", { anchor: 1, head: 1 })
    expect(first.getLocalState()).toEqual({
      user: { name: "Local" },
      editorId: firstId,
      cursor: { anchor: 1, head: 1 },
    })
    expect(second.getLocalState()).toBeNull()

    second.setLocalStateField("cursor", { anchor: 2, head: 2 })
    first.setLocalStateField("cursor", null)
    expect(awareness.getLocalState()).toEqual({
      user: { name: "Local" },
      editorId: secondId,
      cursor: { anchor: 2, head: 2 },
    })
    second.setLocalStateField("cursor", null)
    expect(awareness.getLocalState()).toEqual({
      user: { name: "Local" },
      editorId: secondId,
      cursor: null,
    })

    awareness.setLocalState(null)
    first.setLocalStateField("cursor", null)
    expect(awareness.getLocalState()).toBeNull()
  } finally {
    awareness.destroy()
    doc.destroy()
  }
})

test("filters remote presence and forwards awareness events until unsubscribed", () => {
  const localDoc = new Y.Doc()
  const remoteDoc = new Y.Doc()
  const local = new Awareness(localDoc)
  const remote = new Awareness(remoteDoc)
  try {
    const firstId = "worksheet:content:root:rich-text:first"
    const secondId = "worksheet:answers:root:rich-text:first"
    const first = createEditorSpecificAwareness(firstId, local)
    const second = createEditorSpecificAwareness(secondId, local)
    let events = 0
    const listener = () => {
      events++
    }
    first.on("change", listener)

    remote.setLocalState({ editorId: firstId, user: { name: "Remote" } })
    applyAwarenessUpdate(local, encodeAwarenessUpdate(remote, [remote.clientID]), "remote")
    expect(events).toBe(1)
    expect(first.getStates().get(remote.clientID)).toEqual({
      editorId: firstId,
      user: { name: "Remote" },
    })
    expect(second.getStates().size).toBe(0)

    first.off("change", listener)
    remote.setLocalState({ editorId: secondId, user: { name: "Remote" } })
    applyAwarenessUpdate(local, encodeAwarenessUpdate(remote, [remote.clientID]), "remote")
    expect(events).toBe(1)
    expect(first.getStates().size).toBe(0)
    expect(second.getStates().get(remote.clientID)).toEqual({
      editorId: secondId,
      user: { name: "Remote" },
    })
  } finally {
    local.destroy()
    remote.destroy()
    localDoc.destroy()
    remoteDoc.destroy()
  }
})
