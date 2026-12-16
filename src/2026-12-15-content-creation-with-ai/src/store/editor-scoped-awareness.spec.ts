import { expect, test } from "bun:test"

import { createPeer } from "@editor/test-utils/yjs-peer"

import { createEditorSpecificAwareness } from "./editor-scoped-awareness.ts"

test("clearing a previous editor's cursor leaves the active cursor and user intact", () => {
  using peer = createPeer()
  const first = createEditorSpecificAwareness("first", peer.awareness)
  const second = createEditorSpecificAwareness("second", peer.awareness)
  const user = { name: "Ada" }
  peer.awareness.setLocalStateField("user", user)
  first.setLocalStateField("cursor", { anchor: 1, head: 1 })
  expect(second.getLocalState()).toBeNull()

  const cursor = { anchor: 2, head: 2 }
  second.setLocalStateField("cursor", cursor)
  first.setLocalStateField("cursor", null)

  expect(first.getLocalState()).toBeNull()
  expect(second.getLocalState()).toEqual({ user, editorId: "second", cursor })

  second.setLocalStateField("cursor", null)
  expect(peer.awareness.getLocalState()).toEqual({ user, editorId: "second", cursor: null })
})

test("clearing a cursor does not recreate absent presence", () => {
  using peer = createPeer()
  const editor = createEditorSpecificAwareness("first", peer.awareness)
  peer.awareness.setLocalState(null)

  editor.setLocalStateField("cursor", null)

  expect(peer.awareness.getLocalState()).toBeNull()
})

test("remote presence follows the user between editors", () => {
  using local = createPeer()
  using remote = createPeer()
  const first = createEditorSpecificAwareness("first", local.awareness)
  const second = createEditorSpecificAwareness("second", local.awareness)
  const id = remote.awareness.clientID

  remote.awareness.setLocalState({ editorId: "first" })
  local.syncPresenceFrom(remote)
  expect(first.getStates().has(id)).toBe(true)
  expect(second.getStates().has(id)).toBe(false)

  remote.awareness.setLocalState({ editorId: "second" })
  local.syncPresenceFrom(remote)
  expect(first.getStates().has(id)).toBe(false)
  expect(second.getStates().has(id)).toBe(true)
})
